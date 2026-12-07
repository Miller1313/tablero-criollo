// Tablero 3D "Cocotazo World": el tablero se arma en 3D (meseta de tepuy, casillas de caramelo,
// escaleras de bambú, túneles, palmeras, coco gigante en la META) y se fotografía UNA sola vez.
// El resultado es una imagen del mismo tamaño y en las mismas posiciones que el tablero de siempre,
// así las fichas, animaciones y cámara del juego funcionan igual y el teléfono no trabaja de más.
// Si algo falla (teléfono sin WebGL, etc.) el juego usa la imagen normal del tablero.
import { GRID, ESCALERAS, CONDUCTOS, DINERO, PUNTOS, cellType, ANCHORS } from "../data/board.js";
import { P, U, BW, BH, THEMES, TUNNEL_SPOTS, ensureTunnelSpots, useBoard } from "./board.js";

const SH = 0.6;            // cuánto se ve el "costado" de las cosas (vista oblicua)
const OUT_W = 2048;        // ancho de la imagen final (igual que los tableros .jpg)
const cache = {};

const COLC = { T: ["#b48cff", "#7a4fd8", "#3e1f80"], P: ["#6fb0ff", "#2f6fd8", "#183c80"], B: ["#ffc25a", "#e07a12", "#7a3e08"], R: ["#5fe0d6", "#14a0a8", "#08545a"], X: ["#ff6fa8", "#d0266a", "#6e0f38"], plus: ["#ffe27a", "#e0a820", "#7a5406"], minus: ["#ff8a72", "#d43a2a", "#6e1610"], pt: ["#8fe07a", "#3fa83a", "#1c5a18"], v: ["#fff8e6", "#ecd9ac", "#8a6c3a"], start: ["#7cf08a", "#1f9a45", "#0d4a20"], finish: ["#ffe066", "#d4a017", "#6e4f06"] };
const ICON = { T: "🃏", P: "❓", B: "⚔️", R: "🌀" };
const EMO = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const gxp = (x) => (x - 1) * U + 80 + U / 2, gyp = (y) => y * U + 80 + U / 2;
const typeOf = (n) => (n === 0 ? "start" : n >= 155 ? "finish" : cellType(n));

export function board3D(theme) {
  if (!cache[theme]) cache[theme] = build(theme).catch((e) => { delete cache[theme]; throw e; });
  return cache[theme];
}

async function build(theme) {
  const THREE = await import("three");
  useBoard(theme);
  ensureTunnelSpots(theme);
  const TH = THEMES[theme] || THEMES.selva;
  try { await Promise.race([document.fonts.load('40px "Archivo Black"'), new Promise((r) => setTimeout(r, 1500))]); } catch {}

  const K = OUT_W / BW, OW = OUT_W, OH = Math.round(BH * K);
  const glc = document.createElement("canvas"); glc.width = OW; glc.height = OH;
  const R = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "default" });
  if (!R.getContext()) throw new Error("sin WebGL");
  R.useLegacyLights = true;
  R.setPixelRatio(1); R.setSize(OW, OH, false); R.setClearColor(0x000000, 0);
  R.toneMapping = THREE.NoToneMapping;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // todo lo del tablero va dentro de "root": una vista oblicua donde lo que está a la altura de las
  // casillas queda exactamente en su sitio de siempre y lo alto/bajo deja ver su costado
  const root = new THREE.Group(); root.matrixAutoUpdate = false;
  root.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, 0, -SH, 1, 0, 0, 0, 0, 1);
  scene.add(root);
  const cam = new THREE.OrthographicCamera(-BW / 2, BW / 2, BH / 2, -BH / 2, 10, 20000);
  cam.position.set(BW / 2, 6000, BH / 2); cam.up.set(0, 0, -1); cam.lookAt(BW / 2, 0, BH / 2);

  scene.add(new THREE.HemisphereLight("#fff3e0", "#5a4a36", 0.55));
  const sun = new THREE.DirectionalLight("#ffe2c0", 0.62);
  sun.position.set(BW / 2 - 900, 2600, BH / 2 - 1300); sun.target.position.set(BW / 2, 0, BH / 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1700, right: 1700, top: 1500, bottom: -1500, near: 100, far: 8000 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1.5;
  scene.add(sun, sun.target);

  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  const tmp = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, mat, list, set, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    let colored = false;
    list.forEach((it, i) => { tmp.position.set(0, 0, 0); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); const c = set(tmp, it, i); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); if (c) { col.set(c); m.setColorAt(i, col); colored = true; } });
    if (!colored && m.instanceColor) m.instanceColor = null;
    m.castShadow = shadow; m.receiveShadow = true; root.add(m); return m;
  };
  const roundRect = (w, d, r) => { const s = new THREE.Shape(), x = w / 2 - r, z = d / 2 - r; s.moveTo(-x, -z - r); s.lineTo(x, -z - r); s.quadraticCurveTo(x + r, -z - r, x + r, -z); s.lineTo(x + r, z); s.quadraticCurveTo(x + r, z + r, x, z + r); s.lineTo(-x, z + r); s.quadraticCurveTo(-x - r, z + r, -x - r, z); s.lineTo(-x - r, -z); s.quadraticCurveTo(-x - r, -z - r, -x, -z - r); return s; };
  const slab = (w, d, r, h, bev) => { const g = new THREE.ExtrudeGeometry(roundRect(w, d, r), { depth: h, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); return g; };
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };

  // ---------- meseta del tepuy ----------
  const TOP = -30, WALL = 95;
  const x0 = 34, x1 = BW - 34, z0 = 30, z1 = BH - 82;
  const edge = new THREE.Shape(), pts = [];
  const perim = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
  perim.forEach(([ax, az, bx, bz], s) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 55); for (let i = 0; i < n; i++) { const t = i / n, w = (hash(s * 31 + i, 7) - 0.5) * 26; const nx = (bz - az) / L, nz = -(bx - ax) / L; pts.push([ax + (bx - ax) * t + nx * w, az + (bz - az) * t + nz * w]); } });
  pts.forEach(([x, z], i) => (i ? edge.lineTo(x, -z) : edge.moveTo(x, -z)));
  const plat = new THREE.ExtrudeGeometry(edge, { depth: WALL, bevelEnabled: true, bevelThickness: 8, bevelSize: 10, bevelSegments: 2, curveSegments: 2 });
  plat.rotateX(-Math.PI / 2); plat.translate(0, TOP - WALL - 8, 0);
  const grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = TH.isle || "#7fcf4a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${hash(i, 1) > 0.5 ? "255,255,220" : "20,60,10"},${0.05 + hash(i, 2) * 0.09})`; const r = 2 + hash(i, 3) * 9; g.beginPath(); g.ellipse(hash(i, 4) * w, hash(i, 5) * h, r, r * 0.6, hash(i, 6) * 3, 0, 7); g.fill(); } }, 1 / 260, 1 / 260);
  const rock = canvasTex(64, 256, (g, w, h) => { const st = ["#c86a4a", "#b85a3e", "#d47a54", "#a64e36", "#c46448"]; for (let y = 0; y < h; y += 16) { g.fillStyle = st[(y / 16) % st.length]; g.fillRect(0, y, w, 16); } for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(60,20,10,.25)"; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 10 + hash(i, 3) * 30); } }, 1 / 64, 1 / 130);
  const platM = new THREE.Mesh(plat, [std("#ffffff", { map: grass, roughness: 0.95 }), std("#ffffff", { map: rock, roughness: 0.95, flatShading: true })]);
  platM.receiveShadow = true; root.add(platM);

  // ---------- casillas de caramelo (dos tonos) ----------
  const cells = []; for (let n = 0; n <= 155; n++) if (P[n]) cells.push(n);
  const sz = (n) => (n === 0 || n === 155 ? 92 : 84);
  inst(slab(84, 84, 16, 16, 5), std("#ffffff", { roughness: 0.45 }), cells, (o, n) => { o.position.set(P[n][0], TOP + 1, P[n][1]); const s = sz(n) / 84; o.scale.set(s, 1, s); return COLC[typeOf(n)][1]; });
  inst(slab(78, 78, 14, 3, 4), std("#ffffff", { roughness: 0.28 }), cells, (o, n) => { o.position.set(P[n][0], -11, P[n][1]); const s = sz(n) / 84; o.scale.set(s, 1, s); return COLC[typeOf(n)][0]; });
  const glossG = new THREE.CircleGeometry(14, 14); glossG.rotateX(-Math.PI / 2);
  inst(glossG, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }), cells, (o, n) => { o.position.set(P[n][0] - 22, 0.6, P[n][1] - 24); o.scale.set(1.5, 1, 0.6); o.rotation.y = 0.55; }, false);
  // uniones del camino
  const links = []; for (let n = 0; n < 155; n++) if (P[n] && P[n + 1]) links.push(n);
  inst(new THREE.BoxGeometry(30, 10, 24), std("#ffe0b0", { roughness: 0.5 }), links, (o, n) => { const [ax, az] = P[n], [bx, bz] = P[n + 1]; o.position.set((ax + bx) / 2, -16, (az + bz) / 2); o.rotation.y = -Math.atan2(bz - az, bx - ax); });

  // ---------- escaleras de bambú ----------
  const railM = std("#c9b24a", { roughness: 0.55 }), rungG = new THREE.CylinderGeometry(4.5, 4.5, 34, 8); rungG.rotateZ(Math.PI / 2);
  const rungs = [];
  for (const [a, b] of ESCALERAS) {
    if (!P[a] || !P[b]) continue;
    const [ax, az] = P[a], [bx, bz] = P[b], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ins = Math.min(34, L / 4);
    const p1 = new THREE.Vector3(ax + ux * ins, 2, az + uz * ins), p2 = new THREE.Vector3(bx - ux * ins, 2, bz - uz * ins);
    const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y = 26 + L * 0.06;
    const cur = new THREE.QuadraticBezierCurve3(p1, mid, p2), side = new THREE.Vector3(-uz, 0, ux).multiplyScalar(15);
    for (const s of [1, -1]) { const pp = cur.getPoints(24).map((p) => p.clone().addScaledVector(side, s)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 32, 5.5, 6), railM); m.castShadow = true; m.receiveShadow = true; root.add(m); }
    const n = Math.max(3, Math.round(cur.getLength() / 24));
    for (let i = 1; i < n; i++) rungs.push([cur, i / n]);
  }
  inst(rungG, std("#ffffff", { roughness: 0.6 }), rungs, (o, [cur, t], i) => { const p = cur.getPoint(t); o.position.copy(p); o.lookAt(p.clone().add(cur.getTangent(t))); return i % 2 ? "#9fc94a" : "#e6d27a"; });

  // ---------- túneles: montículos con su entrada de color ----------
  const tun = [];
  for (const k in TUNNEL_SPOTS) { const t = TUNNEL_SPOTS[k]; if (t.in) tun.push([t.in, t.color]); if (t.out) tun.push([t.out, t.color]); }
  const mound = new THREE.SphereGeometry(46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  inst(mound, std("#8a5a34", { roughness: 0.9, flatShading: true }), tun, (o, [[x, z]]) => { o.position.set(x, TOP, z + 6); o.scale.set(1, 0.85, 0.8); });
  const holeG = new THREE.CircleGeometry(21, 18, 0, Math.PI);
  inst(holeG, new THREE.MeshBasicMaterial({ color: "#120a04" }), tun, (o, [[x, z]]) => { o.position.set(x, TOP + 0.5, z + 42); }, false);
  const ringG = new THREE.TorusGeometry(25, 5, 8, 20, Math.PI);
  inst(ringG, std("#ffffff", { roughness: 0.4 }), tun, (o, [[x, z], c]) => { o.position.set(x, TOP + 0.5, z + 41); return c; });

  // ---------- mazos de tarjetas y preguntas dentro de medio coco ----------
  const decks = ANCHORS ? [[gxp(ANCHORS.deckT[0]), gyp(ANCHORS.deckT[1]), "T"], [gxp(ANCHORS.deckP[0]), gyp(ANCHORS.deckP[1]), "P"]] : [[gxp(6.5), gyp(2.4), "T"], [gxp(14.6), gyp(10.6), "P"]];
  const bowlG = new THREE.SphereGeometry(100, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const shellM = std("#6b3e1f", { roughness: 0.95, side: THREE.DoubleSide });
  for (const [x, z, k] of decks) {
    const bowl = new THREE.Mesh(bowlG, shellM); bowl.position.set(x, TOP + 62, z); bowl.scale.set(1, 0.62, 0.9); bowl.castShadow = true; bowl.receiveShadow = true; root.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(100, 7, 8, 32), std("#f4ead6", { roughness: 0.5 })); rim.rotation.x = -Math.PI / 2; rim.position.set(x, TOP + 62, z); rim.scale.set(1, 0.9, 1); root.add(rim);
    const cd = k === "T" ? COLC.T : COLC.P;
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(110, 6, 146), std(i % 2 ? cd[2] : cd[1], { roughness: 0.4 })); c.position.set(x - i * 2, TOP + 52 + i * 6, z - i * 3); c.rotation.y = (i - 2) * 0.06; c.castShadow = true; root.add(c); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(110, 4, 146), std(cd[0], { roughness: 0.3 })); top.position.set(x - 10, TOP + 84, z - 15); top.rotation.y = 0.05; top.castShadow = true; root.add(top);
  }

  // ---------- META: coco gigante abierto con bandera ----------
  if (P[155]) {
    const [mx, mz] = P[155];
    const coco = new THREE.Mesh(new THREE.SphereGeometry(62, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellM); coco.position.set(mx + 4, -4, mz + 4); coco.scale.set(1, 0.55, 1); coco.castShadow = true; root.add(coco);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 150, 8), std("#f2f2f2", { metalness: 0.4, roughness: 0.3 })); pole.position.set(mx + 40, 70, mz - 30); pole.castShadow = true; root.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(70, 44, 2), std("#ffd23d", { roughness: 0.5 })); flag.position.set(mx + 76, 120, mz - 30); flag.castShadow = true; root.add(flag);
  }

  // ---------- vegetación en los huecos (nunca tapa casillas) ----------
  const OCC = new Set(GRID.map(([x, y]) => x + "," + y));
  const nearLadder = (px, pz) => ESCALERAS.some(([a, b]) => { if (!P[a] || !P[b]) return false; const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1; let t = ((px - x1) * dx + (pz - y1) * dy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (x1 + t * dx), pz - (y1 + t * dy)) < 70; });
  const nearThing = (px, pz) => tun.some(([[x, z]]) => Math.hypot(x - px, z - pz) < 90) || decks.some(([x, z]) => Math.hypot(x - px, z - pz) < 190) || (P[155] && Math.hypot(P[155][0] + 70 - px, P[155][1] - pz) < 110);
  const tall = [], low = [], rocks = [], flowers = [];
  for (let gx = 0; gx <= 23; gx++) for (let gy = -1; gy <= 17; gy++) {
    if (OCC.has(gx + "," + gy)) continue;
    const jx = (hash(gx, gy) - 0.5) * 34, jz = (hash(gy, gx) - 0.5) * 30;
    const x = gxp(gx) + jx, z = gyp(gy) + jz;
    if (x < x0 + 40 || x > x1 - 40 || z < z0 + 40 || z > z1 - 40) continue;
    if (nearLadder(x, z) || nearThing(x, z)) continue;
    const r = hash(gx * 3 + 1, gy * 7 + 2);
    // lo alto solo donde la casilla de arriba está libre: así su copa no tapa ninguna casilla
    const northFree = !OCC.has(gx + "," + (gy - 1)) && !OCC.has(gx + "," + (gy - 2));
    if (northFree && r < 0.62) tall.push([x, z, 0.72 + hash(gx, gy * 5) * 0.2, gx * 17 + gy]);
    else if (r < 0.75) rocks.push([x, z, 0.7 + hash(gx, gy) * 0.5]);
    else if (r < 0.95) flowers.push([x, z]);
    else low.push([x, z, 0.8]);
  }
  const kind = (TH.icons && TH.icons.P) || "🌴";
  if (kind === "🌲") pines(tall); else if (kind === "🌵") cactus(tall); else if (kind === "🌴") palms(tall); else roundTrees(tall);
  roundTrees(low, 0.45);
  inst(new THREE.DodecahedronGeometry(20, 0), std("#b9a58c", { roughness: 0.9, flatShading: true }), rocks, (o, [x, z, s]) => { o.position.set(x, TOP + 8 * s, z); o.scale.set(s * 1.3, s * 0.8, s); o.rotation.y = x; });
  const fl = []; flowers.forEach(([x, z], i) => { for (let k = 0; k < 4; k++) fl.push([x + (hash(i, k) - 0.5) * 50, z + (hash(k, i) - 0.5) * 40, i + k]); });
  inst(new THREE.SphereGeometry(7, 8, 6), std("#ffffff", { roughness: 0.6 }), fl, (o, [x, z, c]) => { o.position.set(x, TOP + 5, z); return ["#ff5f8f", "#ffd23d", "#ffffff", "#b48cff", "#ff8a3d"][c % 5]; }, false);

  function palms(list) {
    const trunk = [], fr = [], nuts = [];
    list.forEach(([x, z, s, sd]) => {
      const lx = (hash(sd, 4) - 0.5) * 50 * s, lz = (hash(sd, 8) - 0.2) * 30 * s, h = 100 * s;
      for (let k = 0; k < 7; k++) { const t = k / 7; trunk.push([x + lx * t * t, TOP + 8 + h * t, z + lz * t * t, s * (1 - t * 0.25)]); }
      const top = [x + lx, TOP + h + 6, z + lz];
      for (let k = 0; k < 8; k++) fr.push([top, (k / 8) * Math.PI * 2 + sd, s]);
      nuts.push([top[0], top[1] - 8, top[2], s]);
    });
    inst(new THREE.CylinderGeometry(6, 7.5, 17, 7), std("#8a5f36", { roughness: 0.9 }), trunk, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
    const leaf = new THREE.ConeGeometry(11, 78, 4, 1); leaf.scale(1, 1, 0.22); leaf.translate(0, 39, 0); leaf.rotateZ(-1.2);
    inst(leaf, std("#ffffff", { roughness: 0.75, flatShading: true }), fr, (o, [p, a, s], i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, a, 0); o.scale.setScalar(s); return i % 2 ? "#3fae3a" : "#2c8e33"; });
    inst(new THREE.SphereGeometry(7, 8, 6), std("#5a3518"), nuts, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
  }
  function roundTrees(list, k = 1) {
    inst(new THREE.CylinderGeometry(5, 7, 40, 6), std("#6b4426"), list, (o, [x, z, s]) => { o.position.set(x, TOP + 20 * s * k, z); o.scale.setScalar(s * k); });
    inst(new THREE.IcosahedronGeometry(34, 1), std("#ffffff", { roughness: 0.85, flatShading: true }), list, (o, [x, z, s], i) => { o.position.set(x, TOP + 62 * s * k, z); o.scale.set(s * k, s * k * 1.1, s * k); o.rotation.y = i; return ["#2f9e44", "#47b648", "#5fc24a", "#3a8f3a", "#e85d9c"][i % 5]; });
  }
  function pines(list) {
    inst(new THREE.CylinderGeometry(5, 6, 30, 5), std("#5a3a1e"), list, (o, [x, z, s]) => { o.position.set(x, TOP + 15 * s, z); o.scale.setScalar(s); });
    for (const [h, r, y] of [[54, 34, 44], [44, 26, 72], [34, 16, 96]]) inst(new THREE.ConeGeometry(r, h, 7), std("#2f6b3a", { roughness: 0.9, flatShading: true }), list, (o, [x, z, s]) => { o.position.set(x, TOP + y * s, z); o.scale.setScalar(s); });
  }
  function cactus(list) {
    const m = std("#4f9a3a", { roughness: 0.7 });
    inst(new THREE.CapsuleGeometry(11, 70, 4, 8), m, list, (o, [x, z, s]) => { o.position.set(x, TOP + 46 * s, z); o.scale.setScalar(s); });
    inst(new THREE.CapsuleGeometry(7, 26, 4, 8), m, list, (o, [x, z, s]) => { o.position.set(x + 18 * s, TOP + 58 * s, z); o.scale.setScalar(s); });
    inst(new THREE.CapsuleGeometry(7, 20, 4, 8), m, list, (o, [x, z, s]) => { o.position.set(x - 17 * s, TOP + 48 * s, z); o.scale.setScalar(s); });
  }

  // ---------- foto ----------
  scene.updateMatrixWorld(true);
  R.render(scene, cam);
  const out = document.createElement("canvas"); out.width = OW; out.height = OH;
  const g = out.getContext("2d");
  g.drawImage(glc, 0, 0);
  // dispose: el 3D ya no se necesita
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
  R.dispose(); try { R.forceContextLoss(); } catch {}

  // ---------- textos e íconos encima de las casillas (2D nítido) ----------
  g.scale(K, K); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  const S = (x, y, z) => [x, z - SH * y];   // punto 3D -> imagen
  const txt = (s, x, y, fs, fill, stroke, lw) => { g.font = `${fs}px "Archivo Black",sans-serif`; if (stroke) { g.lineWidth = lw || fs * 0.22; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
  const emo = (e, x, y, fs) => { g.font = `${fs}px ${EMO}`; g.fillText(e, x, y); };
  for (const n of cells) {
    const [x, y] = P[n], t = typeOf(n), d = COLC[t][2];
    if (t === "start") { emo("🚩", x, y - 10, 36); txt("SALIDA", x, y + 28, 15, "#fff", d, 4); continue; }
    if (t === "finish") { emo("🏆", x, y - 30, 36); txt("LLEGADA", x, y + 30, 14, "#fff", d, 4); continue; }
    if (t === "v") { txt(String(n), x, y + 2, n > 99 ? 40 : 46, "#5a3c10", "#fff", 5); continue; }
    if (ICON[t]) emo(ICON[t], x, y + 4, 42);
    if (t === "X") txt("X$", x, y + 4, 34, "#fff", d, 7);
    if (t === "plus" || t === "minus") txt((t === "plus" ? "+" : "−") + Math.abs(DINERO[n]) + "$", x, y + 4, Math.abs(DINERO[n]) >= 10 ? 27 : 31, "#fff", d, 7);
    if (t === "pt") txt("★+" + PUNTOS[n], x, y + 4, 28, "#fff", d, 7);
    g.fillStyle = d; g.beginPath(); g.arc(x + 27, y - 27, 14, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.stroke();
    txt(String(n), x + 27, y - 26, n > 99 ? 11 : 13, "#fff");
  }
  for (const [x, z, k] of decks) {
    const [sx, sy] = S(x - 10, TOP + 87, z - 15);
    if (k === "T") emo("🃏", sx, sy, 58); else txt("?", sx, sy + 4, 76, "#fff", COLC.P[2], 8);
    const [lx, ly] = S(x, TOP, z + 118);
    g.fillStyle = k === "T" ? COLC.T[2] : COLC.P[2]; g.beginPath(); g.roundRect ? g.roundRect(lx - 92, ly - 16, 184, 32, 16) : g.rect(lx - 92, ly - 16, 184, 32); g.fill(); g.strokeStyle = "#f3d877"; g.lineWidth = 2.5; g.stroke();
    txt(k === "T" ? "TARJETAS" : "PREGUNTAS", lx, ly + 1, 18, "#f3d877");
  }
  for (const key in TUNNEL_SPOTS) {
    const t = TUNNEL_SPOTS[key], [a, b] = key.split("-").map(Number), c = CONDUCTOS.find(([p, q]) => p === a && q === b), cost = c ? c[2] : 0;
    for (const kind of ["in", "out"]) {
      if (!t[kind]) continue;
      const [x, z] = t[kind], lab = kind === "in" ? `🚇 ${a} → ${b} · ${cost}$` : `túnel de ${a}`;
      const [sx, sy] = S(x, 40, z - 30); g.font = '15px "Archivo Black",sans-serif'; const w = g.measureText(lab).width + 24;
      g.fillStyle = "#1a1208"; g.beginPath(); g.roundRect ? g.roundRect(sx - w / 2, sy - 14, w, 28, 14) : g.rect(sx - w / 2, sy - 14, w, 28); g.fill(); g.strokeStyle = t.color; g.lineWidth = 2.5; g.stroke();
      txt(lab, sx, sy + 1, 15, "#fff3dc");
    }
  }
  return out;
}
