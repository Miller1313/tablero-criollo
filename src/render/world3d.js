// ============================================================================
// Cocotazo World (propuesta C aprobada): escenario 3D en tiempo real con Three.js.
// SOLO representa el tablero: la lógica del juego no se toca. Las casillas salen de
// GRID/P (los mismos datos del juego), así que cada número queda en su sitio.
// La capa de fichas/efectos (SVG del juego) se proyecta sobre el suelo 3D con la
// misma cámara, de modo que todo coincide.
// ============================================================================
import * as THREE from "three";
THREE.ColorManagement.enabled = false; // mismos colores que la vista previa aprobada
import { GRID, ESCALERAS, CONDUCTOS, DINERO, PUNTOS, cellType, ANCHORS, TUNNEL_COLORS } from "../data/board.js";
import { P, U, BW, BH, TUNNEL_SPOTS } from "./board.js";

const FIN = 155;
const PITCH = Math.atan2(18, 16.5);          // ángulo de cámara de la vista previa aprobada (~47.5°)
export const TOP_Y = 0.44;                    // altura de la cara de las casillas (donde se paran las fichas)
const COL = { T: "#9b6cf0", P: "#3f86f0", B: "#f09a2a", R: "#22b8bf", X: "#ec3f86", plus: "#f2c234", minus: "#e0503a", pt: "#5cc24e", v: "#f6ead0", start: "#ffffff", finish: "#ffd23d" };
const ICON = { T: "🃏", P: "❓", B: "⚔️", R: "🌀" };
const EMO = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
const typeOf = (n) => (n === 0 ? "start" : n >= FIN ? "finish" : cellType(n));
// tablero (px del juego) <-> mundo 3D (1 unidad = 1 casilla)
export const toW = (bx, by) => [(bx - BW / 2) / U, (by - BH / 2) / U];
const fromW = (wx, wz) => [wx * U + BW / 2, wz * U + BH / 2];

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); const u = sm(xf), v = sm(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;

// calidad automática: los teléfonos sencillos usan menos resolución, sombras más pequeñas y sin animaciones de fondo
export function pickQuality(pref) {
  if (pref === "alta" || pref === "baja") return pref;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  return mem <= 3 || cores <= 4 ? "baja" : "alta";
}

export function createWorld3D(host, { quality = "alta", onLost } = {}) {
  const HQ = quality === "alta";
  const canvas = document.createElement("canvas");
  canvas.className = "w3d";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: HQ, alpha: true, powerPreference: HQ ? "high-performance" : "low-power" });
  renderer.useLegacyLights = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, HQ ? 1.75 : 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = HQ ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  host.prepend(canvas);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#ffb38a", 34, 80);
  const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 400);
  const anim = [];
  let lost = false, dirty = true, raf = 0, last = 0, W = 1, H = 1, vpR = { x: 0, y: 0, w: 1, h: 1 };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); onLost && onLost(); });

  // ------------------------------------------------------------ utilidades
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  const o3 = new THREE.Object3D(), cc = new THREE.Color();
  function inst(geo, mat, list, setup, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    let col = false;
    list.forEach((it, i) => { o3.position.set(0, 0, 0); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); const c = setup(o3, it, i); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); if (c) { cc.set(c); m.setColorAt(i, cc); col = true; } });
    m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
  }
  function roundTile(size, r, depth, bevel) {
    const s = size / 2 - r, sh = new THREE.Shape();
    sh.moveTo(-s, -s - r); sh.lineTo(s, -s - r); sh.quadraticCurveTo(s + r, -s - r, s + r, -s); sh.lineTo(s + r, s); sh.quadraticCurveTo(s + r, s + r, s, s + r); sh.lineTo(-s, s + r); sh.quadraticCurveTo(-s - r, s + r, -s - r, s); sh.lineTo(-s - r, -s); sh.quadraticCurveTo(-s - r, -s - r, -s, -s - r);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: HQ ? 3 : 2, curveSegments: HQ ? 4 : 3 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
  }
  const cellXZ = (n) => toW(P[n][0], P[n][1]);
  const cellPts = []; for (let n = 0; n <= FIN; n++) if (P[n]) cellPts.push(cellXZ(n));
  function distPath(x, z) { let d = 1e9; for (const [cx, cz] of cellPts) { const dx = Math.max(0, Math.abs(x - cx) - 0.45), dz = Math.max(0, Math.abs(z - cz) - 0.45); const q = dx * dx + dz * dz; if (q < d) d = q; } return Math.sqrt(d); }
  function freeSpots(minD, area, step) { const out = []; for (let x = area[0]; x <= area[1]; x += step) for (let z = area[2]; z <= area[3]; z += step) { const jx = x + (hash(x, z) - 0.5) * 0.7, jz = z + (hash(z, x) - 0.5) * 0.7; if (distPath(jx, jz) >= minD) out.push([jx, jz]); } return out; }

  // ------------------------------------------------------------ luz (atardecer rosado)
  scene.add(new THREE.HemisphereLight("#ffc1e3", "#3a6a3a", 0.62));
  const sun = new THREE.DirectionalLight("#ffd2a8", 2.0); sun.position.set(-12, 18, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(HQ ? 2048 : 1024, HQ ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 80 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun);

  // ------------------------------------------------------------ meseta del tepuy y selva baja
  const hfn = (x, z) => {
    const e = Math.hypot(Math.max(0, Math.abs(x) - 12.6), Math.max(0, Math.abs(z) - 9.8));
    let y = -0.04 + sm(Math.min(1, Math.max(0, (distPath(x, z) - 0.5) / 2))) * fbm(x * 0.3 + 5, z * 0.3) * 0.9;
    if (e > 0) y -= Math.min(7, e * 6) - fbm(x * 0.4, z * 0.4) * Math.min(1, e) * 1.2;
    return y;
  };
  {
    const g = new THREE.PlaneGeometry(70, 56, HQ ? 210 : 120, HQ ? 168 : 96); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hfn(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const nr = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = nr.getY(i);
      if (ny < 0.55) { c.set("#c86a4a"); cA.set("#8e3e2a"); c.lerp(cA, (Math.sin(y * 9) + 1) * 0.25); }
      else if (y < -4) { c.set("#2a6e34"); cA.set("#1f5a2c"); c.lerp(cA, fbm(x, z)); }
      else { c.set("#7fcf4a"); cB.set("#5bb23f"); c.lerp(cB, fbm(x * 0.6, z * 0.6) * 0.8); }
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; scene.add(m);
  }
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function roundTrees(spots, greens, trunk, k = 1) {
    inst(new THREE.CylinderGeometry(0.07, 0.1, 0.6, 6), std(trunk), spots, (o, [x, y, z, s]) => { o.position.set(x, y + 0.3 * s * k, z); o.scale.setScalar(s * k); });
    inst(new THREE.IcosahedronGeometry(0.42, 1), std("#ffffff", { roughness: 0.85, flatShading: true }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + 0.8 * s * k, z); o.scale.set(s * k, s * k * 1.1, s * k); o.rotation.y = i; return greens[i % greens.length]; });
  }
  function palms(spots) {
    const trunk = [], fr = [], nuts = [];
    spots.forEach(([x, y, z, s], i) => {
      const lean = (hash(i, 4) - 0.5) * 0.5, lz = (hash(i, 8) - 0.5) * 0.5, top = new THREE.Vector3(x + lean * s * 1.6, y + 1.7 * s, z + lz * s * 1.6);
      for (let k = 0; k < 6; k++) { const t = k / 6; trunk.push([x + lean * s * 1.6 * t * t, y + 1.7 * s * t + 0.14 * s, z + lz * s * 1.6 * t * t, s * (1 - t * 0.3)]); }
      for (let k = 0; k < 7; k++) fr.push([top, (k / 7) * Math.PI * 2 + i, s]);
      nuts.push([top.x, top.y - 0.1 * s, top.z, s]);
    });
    inst(new THREE.CylinderGeometry(0.08, 0.1, 0.32, 7), std("#8a5f36", { roughness: 0.9 }), trunk, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
    const leaf = new THREE.ConeGeometry(0.14, 1.1, 4, 1); leaf.scale(1, 1, 0.18); leaf.translate(0, 0.55, 0); leaf.rotateZ(-1.15);
    inst(leaf, std("#ffffff", { roughness: 0.8, flatShading: true }), fr, (o, [p, a, s], i) => { o.position.copy(p); o.rotation.set(0, a, 0); o.scale.setScalar(s); return i % 2 ? "#3fae3a" : "#2c8e33"; });
    inst(new THREE.SphereGeometry(0.09, 8, 6), std("#5a3518"), nuts, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
  }
  const low = []; for (let i = 0; i < (HQ ? 260 : 130); i++) { const a = rnd() * Math.PI * 2, r = 16 + rnd() * 20, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 0.9; if (Math.abs(x) < 14 && Math.abs(z) < 11) continue; low.push([x, hfn(x, z), z, 1.2 + rnd() * 1.4]); }
  roundTrees(low, ["#1f7a34", "#2c8e3a", "#3aa046", "#d94c8a"], "#4a2e18");
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: "#33b5c9", roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -6.6; scene.add(sea);
  if (HQ) anim.push((t) => { sea.position.y = -6.6 + Math.sin(t * 0.8) * 0.03; });
  // tepuyes del horizonte y Salto Ángel
  function tepui(x, z, r, h) {
    const g = new THREE.CylinderGeometry(r, r * 1.15, h, 18, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vz = p.getZ(i), a = Math.atan2(vz, vx), k = 1 + (hash(Math.round(a * 4), 3) - 0.5) * 0.28; p.setX(i, vx * k); p.setZ(i, vz * k); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, std("#c4644a", { roughness: 0.95, flatShading: true })); m.position.set(x, -6.6 + h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.4, 18), std("#5bb23f", { flatShading: true })); top.position.set(x, -6.6 + h + 0.1, z); scene.add(top);
    return -6.6 + h;
  }
  const t1 = tepui(-21, -14, 5, 12); tepui(19, -16, 6, 10); tepui(-26, 6, 4, 8); tepui(28, 4, 5, 9);
  {
    const cv = document.createElement("canvas"); cv.width = 32; cv.height = 128; const g = cv.getContext("2d"); g.fillStyle = "#bfeaff"; g.fillRect(0, 0, 32, 128);
    for (let i = 0; i < 18; i++) { g.fillStyle = "#ffffff"; g.globalAlpha = 0.35 + hash(i, 1) * 0.5; g.fillRect(hash(i, 2) * 28, hash(i, 5) * 128, 3 + hash(i, 7) * 4, 16 + hash(i, 9) * 30); }
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; const top = t1, bot = -6.6, w = 1.1; tx.repeat.set(w, (top - bot) / 2);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(w, top - bot), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    fall.position.set(-19.5, (top + bot) / 2, -9.4); fall.rotation.y = -0.3; scene.add(fall);
    const foam = new THREE.Mesh(new THREE.SphereGeometry(w * 0.6, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 })); foam.scale.y = 0.25; foam.position.set(-19.5, bot, -9.4); scene.add(foam);
    if (HQ) anim.push((t) => { tx.offset.y = t * 1.6; foam.scale.x = 1 + Math.sin(t * 5) * 0.08; });
  }
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: "#fff1b8", fog: false, transparent: true, opacity: 0.9 })); sunDisc.position.set(6, 6, -45); scene.add(sunDisc);

  // ------------------------------------------------------------ casillas de caramelo (datos reales del juego)
  const cells = []; for (let n = 0; n <= FIN; n++) if (P[n]) cells.push(n);
  const DEPTH = 0.3, FACE = DEPTH + 0.1;
  inst(roundTile(0.9, 0.16, DEPTH, 0.05), std("#ffffff", { roughness: 0.28 }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x, -0.02, z); cc.set(COL[typeOf(n)]).multiplyScalar(0.62); return "#" + cc.getHexString(); });
  inst(roundTile(0.8, 0.14, 0.04, 0.03), std("#ffffff", { roughness: 0.25 }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x, FACE - 0.06, z); return COL[typeOf(n)]; });
  const gl = inst(new THREE.CircleGeometry(0.14, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.32, depthWrite: false }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x - 0.24, FACE + 0.05, z - 0.24); o.scale.set(1.3, 1, 0.55); o.rotation.y = 0.6; }, false);
  gl.receiveShadow = false;
  // números e íconos (un solo atlas, una sola malla)
  {
    const C = 16, S = HQ ? 128 : 96, rows = Math.ceil((FIN + 1) / C), cv = document.createElement("canvas"); cv.width = C * S; cv.height = rows * S;
    const g = cv.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.scale(S / 128, S / 128);
    for (const n of cells) {
      const cx = (n % C) * 128 + 64, cy = Math.floor(n / C) * 128 + 64, t = typeOf(n);
      const out = (txt, fs, col = "#fff", st = "rgba(0,0,0,.55)", y = cy) => { g.font = `${fs}px "Archivo Black",sans-serif`; g.lineWidth = fs * 0.22; g.strokeStyle = st; g.strokeText(txt, cx, y); g.fillStyle = col; g.fillText(txt, cx, y); };
      if (t === "start") { g.font = `58px ${EMO}`; g.fillText("🚩", cx, cy - 14); out("SALIDA", 24, "#2a1a08", "#fff", cy + 38); continue; }
      if (t === "finish") { g.font = `58px ${EMO}`; g.fillText("🏆", cx, cy - 14); out("META", 30, "#2a1a08", "#fff", cy + 38); continue; }
      if (t === "v") { out(String(n), n > 99 ? 50 : 58, "#5a3c10", "#fff"); continue; }
      if (ICON[t]) { g.font = `66px ${EMO}`; g.fillText(ICON[t], cx, cy + 4); }
      if (t === "X") out("X$", 54);
      if (t === "plus" || t === "minus") out((t === "plus" ? "+" : "−") + Math.abs(DINERO[n]) + "$", 44);
      if (t === "pt") out("★+" + PUNTOS[n], 44);
      g.font = '24px "Archivo Black",sans-serif'; g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,.6)"; g.strokeText(n, cx + 40, cy + 44); g.fillStyle = "#fff"; g.fillText(n, cx + 40, cy + 44);
    }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const pos = [], uv = [], idx = [], hs = 0.8 * 0.44;
    for (const n of cells) {
      const [x, z] = cellXZ(n), y = FACE + 0.046, u0 = (n % C) / C, v0 = 1 - Math.floor(n / C) / rows, du = 1 / C, dv = 1 / rows, b = pos.length / 3;
      pos.push(x - hs, y, z - hs, x + hs, y, z - hs, x + hs, y, z + hs, x - hs, y, z + hs);
      uv.push(u0, v0, u0 + du, v0, u0 + du, v0 - dv, u0, v0 - dv);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); lg.setIndex(idx);
    scene.add(new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false })));
  }
  // uniones del camino
  { const L = []; for (let n = 0; n < FIN; n++) if (P[n] && P[n + 1]) L.push(n);
    inst(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8).rotateZ(Math.PI / 2), std("#ffe0b0", { roughness: 0.8 }), L, (o, n) => { const [x1, z1] = cellXZ(n), [x2, z2] = cellXZ(n + 1); o.position.set((x1 + x2) / 2, FACE * 0.4 * 0.55, (z1 + z2) / 2); o.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), 0); }); }

  // ------------------------------------------------------------ escaleras de bambú (puentes en arco)
  const ladderArc = (a, b) => { const [x1, z1] = cellXZ(a), [x2, z2] = cellXZ(b); return 0.9 + Math.hypot(x2 - x1, z2 - z1) * 0.15; };
  {
    const railM = std("#c9b24a", { roughness: 0.7 }), rungs = [];
    for (const [a, b] of ESCALERAS) {
      if (!P[a] || !P[b]) continue;
      const [x1, z1] = cellXZ(a), [x2, z2] = cellXZ(b), y = FACE + 0.05;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, y, z1), new THREE.Vector3((x1 + x2) / 2, y + ladderArc(a, b), (z1 + z2) / 2), new THREE.Vector3(x2, y, z2));
      const side = new THREE.Vector3(-(z2 - z1), 0, x2 - x1).normalize().multiplyScalar(0.17);
      for (const s of [1, -1]) { const pts = curve.getPoints(30).map((p) => p.clone().addScaledVector(side, s)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), HQ ? 40 : 24, 0.05, 6), railM); m.castShadow = true; scene.add(m); }
      const steps = Math.max(5, Math.round(curve.getLength() / 0.24)); for (let i = 1; i < steps; i++) rungs.push([curve, i / steps]);
    }
    inst(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 6).rotateZ(Math.PI / 2), std("#ffffff", { roughness: 0.75 }), rungs, (o, [c, t], i) => { const p = c.getPoint(t); o.position.copy(p); o.lookAt(p.clone().add(c.getTangent(t))); return i % 2 ? "#9fc94a" : "#e6d27a"; });
  }

  // ------------------------------------------------------------ túneles: troncos huecos que se hunden y salen en otra parte
  function label(text, w, color, bg = "#1a1208") {
    const cv = document.createElement("canvas"), fs = 40; const g0 = cv.getContext("2d"); g0.font = `${fs}px "Archivo Black",sans-serif`;
    const tw = Math.ceil(g0.measureText(text).width) + 50; cv.width = tw; cv.height = 70;
    const g = cv.getContext("2d"); g.fillStyle = bg; g.strokeStyle = color; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(3, 3, tw - 6, 64, 32) : g.rect(3, 3, tw - 6, 64); g.fill(); g.stroke();
    g.font = `${fs}px "Archivo Black",sans-serif`; g.fillStyle = "#fff3dc"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, tw / 2, 37);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); sp.scale.set(w, w * 70 / tw, 1); sp.renderOrder = 5; return sp;
  }
  CONDUCTOS.forEach(([a, b, cost], i) => {
    const spot = TUNNEL_SPOTS[`${a}-${b}`], col = (spot && spot.color) || TUNNEL_COLORS[i % TUNNEL_COLORS.length];
    const pin = spot && spot.in ? toW(...spot.in) : cellXZ(a), pout = spot && spot.out ? toW(...spot.out) : cellXZ(b);
    const p1 = new THREE.Vector3(pin[0], 0.1, pin[1]), p2 = new THREE.Vector3(pout[0], 0.1, pout[1]);
    const c = new THREE.CatmullRomCurve3([p1, new THREE.Vector3(p1.x + 0.2, -1.5, p1.z), new THREE.Vector3((p1.x + p2.x) / 2, -1.9, (p1.z + p2.z) / 2), new THREE.Vector3(p2.x + 0.2, -1.5, p2.z), p2]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, HQ ? 60 : 30, 0.13, 10), std("#7a4a24", { roughness: 0.5 })));
    for (const [p, txt] of [[p1, `🚇 ${a} → ${b} · ${cost}$`], [p2, `túnel de ${a}`]]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 8, 20), std(col, { emissive: col, emissiveIntensity: 0.35 })); r.position.copy(p).add(new THREE.Vector3(0, 0.12, 0)); r.rotation.x = -Math.PI / 2; r.castShadow = true; scene.add(r);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({ color: "#120a04" })); hole.rotation.x = -Math.PI / 2; hole.position.copy(p).add(new THREE.Vector3(0, 0.11, 0)); scene.add(hole);
      const lb = label(txt, 1.15, col); lb.position.copy(p).add(new THREE.Vector3(0, 0.75, -0.1)); scene.add(lb);
    }
  });

  // ------------------------------------------------------------ mazos de tarjetas y preguntas en medio coco
  const gxp = (x) => (x - 1) * U + 80 + U / 2, gyp = (y) => y * U + 80 + U / 2;
  const decks = ANCHORS ? [[ANCHORS.deckT, "T"], [ANCHORS.deckP, "P"]].map(([a, k]) => [...toW(gxp(a[0]), gyp(a[1])), k]) : [[...toW(gxp(6.5), gyp(2.4)), "T"], [...toW(gxp(14.6), gyp(10.6)), "P"]];
  const shellM = std("#6b3e1f", { roughness: 0.95, side: THREE.DoubleSide });
  for (const [x, z, k] of decks) {
    const y0 = hfn(x, z);
    const half = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellM); half.position.set(x, y0 + 0.7, z); half.castShadow = true; scene.add(half);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 28), std("#f4ead6", { roughness: 0.5 })); rim.rotation.x = -Math.PI / 2; rim.position.set(x, y0 + 0.7, z); scene.add(rim);
    const g = new THREE.Group(), cd = k === "T" ? ["#7a4fd8", "#ffe14d", "🃏"] : ["#2f6fd8", "#ffe14d", "❓"];
    for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.95), std(i % 2 ? cd[1] : cd[0], { roughness: 0.5 })); c.position.y = i * 0.032; c.rotation.y = (hash(i, 3) - 0.5) * 0.25; c.castShadow = true; g.add(c); }
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 170; const x2 = cv.getContext("2d"); x2.fillStyle = cd[0]; x2.fillRect(0, 0, 128, 170); x2.strokeStyle = cd[1]; x2.lineWidth = 10; x2.strokeRect(6, 6, 116, 158); x2.font = `70px ${EMO}`; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.fillText(cd[2], 64, 88);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); top.rotation.x = -Math.PI / 2; top.position.y = 7 * 0.032 + 0.002; g.add(top);
    g.position.set(x, y0 + 0.72, z); g.rotation.y = 0.3; scene.add(g);
    if (HQ) anim.push((t) => { g.rotation.y = 0.3 + Math.sin(t * 0.8) * 0.08; });
    const lb = label(k === "T" ? "TARJETAS" : "PREGUNTAS", 1.5, "#f3d877", k === "T" ? "#3e1f80" : "#183c80"); lb.position.set(x, y0 + 0.35, z + 1.05); scene.add(lb);
  }

  // ------------------------------------------------------------ META: coco gigante abierto con bandera (al lado de la llegada)
  if (P[FIN]) {
    const [mx, mz] = cellXZ(FIN);
    let best = [mx + 1.6, mz], bd = -1;
    for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, -1.6], [1.3, -1.3], [-1.3, -1.3], [1.3, 1.1], [-1.3, 1.1], [0, 1.4]]) { const d = distPath(mx + dx, mz + dz); if (d > bd) { bd = d; best = [mx + dx, mz + dz]; } }
    const coco = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), std("#6b3e1f", { roughness: 0.95, side: THREE.DoubleSide })); shell.rotation.x = Math.PI; coco.add(shell);
    const meat = new THREE.Mesh(new THREE.CircleGeometry(0.92, 24), std("#fff8ea", { roughness: 0.4 })); meat.rotation.x = -Math.PI / 2; meat.position.y = 0.01; coco.add(meat);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6), std("#dddddd")); pole.position.y = 0.8; coco.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: "#ffd23d", side: THREE.DoubleSide })); flag.position.set(0.36, 1.35, 0); coco.add(flag);
    coco.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    coco.position.set(best[0], hfn(best[0], best[1]) + 0.75, best[1]); coco.scale.setScalar(Math.min(0.85, Math.max(0.45, bd * 0.6))); scene.add(coco);
    if (HQ) anim.push((t) => { flag.rotation.y = Math.sin(t * 2.4) * 0.35; });
  }

  // ------------------------------------------------------------ palmeras, árboles y cocos en los huecos
  {
    const fl = freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], HQ ? 0.8 : 1).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.3])
      .filter(([x, , z]) => !decks.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 1.6));
    palms(fl.filter((_, i) => i % 3 === 0));
    roundTrees(fl.filter((_, i) => i % 3 === 1).slice(0, 40), ["#ff6fa8", "#ffb347", "#3fae3a", "#2c8e33"], "#5a3518", 0.7);
    inst(new THREE.SphereGeometry(0.13, 10, 8), std("#6b3e1f", { roughness: 0.9 }), fl.filter((_, i) => i % 5 === 2), (o, [x, y, z]) => { o.position.set(x + 0.3, y + 0.12, z + 0.2); });
  }

  // ------------------------------------------------------------ loros volando (solo calidad alta)
  if (HQ) {
    const birds = [0, 1, 2, 3, 4, 5];
    const bm = inst(new THREE.ConeGeometry(0.12, 0.5, 4).rotateX(Math.PI / 2), std("#e8394a"), birds, () => {}, false);
    anim.push((t) => { birds.forEach((i) => { const a = t * 0.25 + i * 1.05, r = 9 + i; o3.position.set(Math.cos(a) * r, 3.5 + Math.sin(t + i) * 0.5, Math.sin(a) * r * 0.7 - 3); o3.rotation.set(0, -a, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); bm.setMatrixAt(i, o3.matrix); }); bm.instanceMatrix.needsUpdate = true; });
  }

  // ------------------------------------------------------------ cámara
  const v3 = new THREE.Vector3();
  let target = new THREE.Vector3(), dist = 22, fitDist = 22;
  function placeCam() {
    camera.position.set(target.x, target.y + Math.sin(PITCH) * dist, target.z + Math.cos(PITCH) * dist);
    camera.lookAt(target); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  }
  // ventana del juego: todo el lienzo cubre la pantalla, pero el centro óptico va en el centro del área del tablero
  function setSize(fullW, fullH, vp) {
    W = Math.max(1, fullW); H = Math.max(1, fullH); vpR = vp;
    renderer.setSize(W, H, false); canvas.style.width = W + "px"; canvas.style.height = H + "px";
    camera.aspect = W / H;
    const offX = W / 2 - (vp.x + vp.w / 2), offY = H / 2 - (vp.y + vp.h / 2);
    camera.setViewOffset(W, H, offX, offY, W, H);
    camera.updateProjectionMatrix();
    // distancia que deja todo el tablero dentro del área libre (sin pasar bajo los botones)
    const corners = [[-11.6, -8.8], [11.6, -8.8], [11.6, 8.8], [-11.6, 8.8]];
    let lo = 6, hi = 80; target.set(0, 0, 0.6);
    for (let it = 0; it < 26; it++) {
      dist = (lo + hi) / 2; placeCam();
      const ok = corners.every(([x, z]) => { v3.set(x, TOP_Y, z).project(camera); const sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H; return sx >= vp.x - 2 && sx <= vp.x + vp.w + 2 && sy >= vp.y - 2 && sy <= vp.y + vp.h + 2; });
      if (ok) hi = dist; else lo = dist;
    }
    fitDist = hi;
    dirty = true;
  }
  // la cámara 2D del juego (centro + zoom) gobierna la 3D
  function setView(cbx, cby, zoom) {
    const [wx, wz] = toW(cbx, cby);
    const z = Math.max(1, zoom);
    target.set(wx, 0, wz + 0.6 / z);
    dist = Math.max(3.2, fitDist / z);
    placeCam(); dirty = true;
  }
  // proyección suelo (a la altura de las casillas) -> píxeles dentro del área del tablero
  function toLocal(bx, by) { const [x, z] = toW(bx, by); v3.set(x, TOP_Y, z).project(camera); return [(v3.x + 1) / 2 * W - vpR.x, (1 - v3.y) / 2 * H - vpR.y]; }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP_Y), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  function fromLocal(lx, ly) {
    ndc.set(((lx + vpR.x) / W) * 2 - 1, -(((ly + vpR.y) / H) * 2 - 1)); ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return [BW / 2, BH / 2];
    return fromW(hit.x, hit.z);
  }
  // homografía exacta del suelo: para que la capa SVG (fichas, bananas, efectos) quede pegada al tablero 3D
  function homography() {
    const [cx, cy] = fromLocal(vpR.w / 2, vpR.h / 2), d = 300;
    const src = [[cx - d, cy - d], [cx + d, cy - d], [cx + d, cy + d], [cx - d, cy + d]], dst = src.map(([x, y]) => toLocal(x, y));
    const A = [], b = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    const h = solve(A, b); return h ? [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1] : null;
  }

  // ------------------------------------------------------------ dibujo
  const clock = new THREE.Clock();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || document.hidden) return;
    const animate = HQ && anim.length;
    if (!dirty && !(animate && now - last > 33)) return;   // animaciones de fondo a ~30 fps
    last = now; dirty = false;
    const t = clock.getElapsedTime(); anim.forEach((f) => f(t));
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    canvas, quality, ladderArc,
    setSize, setView, toLocal, fromLocal, homography,
    render() { if (!lost) { dirty = false; renderer.render(scene, camera); } },
    invalidate() { dirty = true; },
    get lost() { return lost; },
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      renderer.dispose(); canvas.remove();
    },
  };
}

// Gauss con pivoteo para la homografía (8x8)
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
