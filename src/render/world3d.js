// ============================================================================
// Cocotazo World: escenario 3D en tiempo real con Three.js.
// SOLO representa el tablero: la lógica del juego no se toca. Las casillas salen de
// GRID/P (los mismos datos del juego), así que cada número queda en su sitio.
// La capa de fichas/efectos (SVG del juego) se proyecta sobre el suelo 3D con la
// misma cámara. Cada escenario (env/biomes/*) se descarga solo cuando se juega en él.
// Calidad adaptativa: BAJO / MEDIO / ALTO, ajustada midiendo los FPS reales.
// ============================================================================
import * as THREE from "three";
import { ESCALERAS, CONDUCTOS, DINERO, PUNTOS, cellType, ANCHORS, TUNNEL_COLORS } from "../data/board.js";
import { P, U, BW, BH, TUNNEL_SPOTS } from "./board.js";
import { makeKit, merge, hash } from "./env/kit.js";
import { addBirds } from "./env/birds.js";
import { BIOMES, biomeOf } from "./env/biomes/index.js";
import { Baker, officer, booth, makeModel, customPawn, pawnKey, sharedMats, glbVersion } from "./models3d.js";
import { createParticles } from "./particles3d.js";
THREE.ColorManagement.enabled = false; // mismos colores que la vista previa aprobada

const FIN = 155;
const PITCH = Math.atan2(18, 16.5);          // ángulo de cámara de la vista previa aprobada (~47.5°)
export const TOP_Y = 0.44;                    // altura de la cara de las casillas (donde se paran las fichas)
const COL = { T: "#9b6cf0", P: "#3f86f0", B: "#f09a2a", R: "#22b8bf", X: "#ec3f86", plus: "#f2c234", minus: "#e0503a", pt: "#5cc24e", v: "#f6ead0", start: "#ffffff", finish: "#ffd23d" };
const ICON = { T: "🃏", P: "❓", B: "⚔️", R: "🌀" };
const EMO = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
const typeOf = (n) => (n === 0 ? "start" : n >= FIN ? "finish" : cellType(n));
export const toW = (bx, by) => [(bx - BW / 2) / U, (by - BH / 2) / U];
const fromW = (wx, wz) => [wx * U + BW / 2, wz * U + BH / 2];

// ---------------------------------------------------------------- niveles de calidad
const DPR = () => window.devicePixelRatio || 1;
export const TIERS = {
  1: { name: "bajo", pr: () => Math.min(DPR(), 1.5), shadows: false, shadowSize: 0, density: 0.4, birds: 0.45, fx: 0.35, wind: false, waves: false, waterSegs: 1, terrain: 96, fps: 30 },
  2: { name: "medio", pr: () => Math.min(DPR(), 1.5), shadows: true, shadowSize: 1024, density: 0.72, birds: 0.75, fx: 0.7, wind: true, waves: true, waterSegs: 40, terrain: 150, fps: 30 },
  3: { name: "alto", pr: () => Math.min(DPR(), 1.75), shadows: true, shadowSize: 2048, density: 1, birds: 1, fx: 1, wind: true, waves: true, waterSegs: 72, terrain: 170, fps: 60 },
};
const LEVEL = { bajo: 1, medio: 2, alto: 3 };
// punto de partida (luego manda la medición real de FPS)
export function guessTier(gl) {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  let gpu = "";
  try { const ext = gl && gl.getExtension("WEBGL_debug_renderer_info"); if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ""); } catch {}
  if (/Mali-(4|T6|T7|G3|G5[12])|Adreno \(TM\) (3|4|50)|PowerVR SGX|PowerVR Rogue GE|SwiftShader|llvmpipe/i.test(gpu)) return 1;
  if (mem <= 2 || cores <= 4) return 1;
  if (mem >= 6 && cores >= 8) return 3;
  return 2;
}
export function pickQuality(pref) { return pref === "bajo" || pref === "medio" || pref === "alto" ? pref : "auto"; }

export async function createWorld3D(host, { theme = "canaima", quality = "auto", onLost, onQuality } = {}) {
  const biomeId = biomeOf(theme);
  const biomeMod = await BIOMES[biomeId]();        // solo se descarga el escenario activo
  // nivel inicial
  const probe = document.createElement("canvas").getContext("webgl");
  const manual = LEVEL[quality] || 0;
  const built = manual || guessTier(probe);         // nivel con el que se construye (techo del ajuste automático)
  try { probe && probe.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
  let level = built;
  const QB = { ...TIERS[built], level: built };

  const canvas = document.createElement("canvas");
  canvas.className = "w3d";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: built === 3 ? "high-performance" : "low-power", stencil: false });
  renderer.useLegacyLights = true;
  renderer.setPixelRatio(QB.pr());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = QB.shadows; renderer.shadowMap.type = built === 3 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;            // nada que proyecte sombra se mueve: se calculan una sola vez
  host.prepend(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 400);
  const anims = [], decor = [], disposables = [], birdMeshes = [], fxPoints = [], waters = [];
  const uTime = { value: 0 };
  let lost = false, dirty = true, raf = 0, last = 0, W = 1, H = 1, vpR = { x: 0, y: 0, w: 1, h: 1 };
  let disposed = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); if (!disposed) onLost && onLost(); });

  // ---------------------------------------------------------------- utilidades del tablero
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  const o3 = new THREE.Object3D(), cc = new THREE.Color();
  function inst(geo, mat, list, setup, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    list.forEach((it, i) => { o3.position.set(0, 0, 0); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); const c = setup(o3, it, i); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); if (c) { cc.set(c); m.setColorAt(i, cc); } });
    m.castShadow = shadow && QB.shadows; m.receiveShadow = QB.shadows; scene.add(m); return m;
  }
  function roundTile(size, r, depth, bevel) {
    const s = size / 2 - r, sh = new THREE.Shape();
    sh.moveTo(-s, -s - r); sh.lineTo(s, -s - r); sh.quadraticCurveTo(s + r, -s - r, s + r, -s); sh.lineTo(s + r, s); sh.quadraticCurveTo(s + r, s + r, s, s + r); sh.lineTo(-s, s + r); sh.quadraticCurveTo(-s - r, s + r, -s - r, s); sh.lineTo(-s - r, -s); sh.quadraticCurveTo(-s - r, -s - r, -s, -s - r);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bevel > 0.04 && built > 1 ? 2 : 1, curveSegments: built === 1 ? 2 : 3 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
  }
  const cellXZ = (n) => toW(P[n][0], P[n][1]);
  const cells = []; for (let n = 0; n <= FIN; n++) if (P[n]) cells.push(n);
  const gxp = (x) => (x - 1) * U + 80 + U / 2, gyp = (y) => y * U + 80 + U / 2;
  const decks = ANCHORS ? [[ANCHORS.deckT, "T"], [ANCHORS.deckP, "P"]].map(([a, k]) => [...toW(gxp(a[0]), gyp(a[1])), k]) : [[...toW(gxp(6.5), gyp(2.4)), "T"], [...toW(gxp(14.6), gyp(10.6)), "P"]];
  const portals = []; for (const key in TUNNEL_SPOTS) { const s = TUNNEL_SPOTS[key]; if (s.in) portals.push(toW(...s.in)); if (s.out) portals.push(toW(...s.out)); }

  // ---------------------------------------------------------------- kit + escenario
  const k = makeKit({ scene, cells: cells.map(cellXZ), Q: QB, uTime, anims, decor, disposables });
  const edge = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - 12.6), Math.max(0, Math.abs(z) - 9.8));
  const hills = (x, z, amp) => -0.04 + k.sm(Math.min(1, Math.max(0, (k.distPath(x, z) - 0.5) / 2))) * k.fbm(x * 0.3 + 5, z * 0.3) * amp;
  let metaSpot = null;
  const nearRes = (x, z) => decks.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 1.6) || portals.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.8) || (metaSpot && Math.hypot(metaSpot[0] - x, metaSpot[1] - z) < 1.2);
  // META: el coco gigante se pone al lado de la llegada, en el hueco más amplio
  if (P[FIN]) { const [mx, mz] = cellXZ(FIN); let bd = -1; for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, -1.6], [1.3, -1.3], [-1.3, -1.3], [1.3, 1.1], [-1.3, 1.1], [0, 1.4]]) { const d = k.distPath(mx + dx, mz + dz); if (d > bd) { bd = d; metaSpot = [mx + dx, mz + dz, bd]; } } }
  Object.assign(k, {
    edge, hills,
    notReserved: ([x, , z]) => !nearRes(x, z),
    notReserved2: ([x, z]) => !nearRes(x, z),
    add: (o) => { scene.add(o); return o; },
    shadowsDirty: () => { renderer.shadowMap.needsUpdate = true; dirty = true; },
    biomeId, decor,
    anim: (f) => anims.push(f),
    birds: (flocks) => { const before = scene.children.length; addBirds(scene, uTime, anims, flocks, { ...QB, birds: 1 }, disposables); scene.children.slice(before).forEach((m) => { if (m.isInstancedMesh) { m.userData.full = m.count; birdMeshes.push(m); } }); },
  });
  const origParticles = k.particles; k.particles = (o) => { const p = origParticles({ ...o, count: Math.round((o.count || 300) / Math.max(0.01, QB.fx)) * 1 }); if (p) { p.userData.full = p.geometry.attributes.position.count; fxPoints.push(p); } return p; };
  const origWater = k.water; k.water = (o) => { const w = origWater(o); waters.push(w); return w; };
  const biome = biomeMod.default(k);
  const hfn = biome.hfn;
  // un escenario puede pedir un acabado propio para casillas y escaleras (p. ej. Caracas: mate y madera, más realista)
  const FIT_PTS = Array.isArray(biome.fitPts) ? biome.fitPts : [];
  const LOOK = { tileRough: 0.28, faceRough: 0.25, tileDark: 0.62, sat: 1, rail: "#c9b24a", rungs: ["#9fc94a", "#e6d27a"], ...(biome.look || {}) };
  if (biome.env) { try { const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(biome.env, 0.04); scene.environment = envRT.texture; disposables.push(envRT, pm); } catch {} }
  const satC = (hex) => { if (LOOK.sat === 1) return hex; const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * LOOK.sat, Math.min(1, hsl.l * (LOOK.lift || 1))); return "#" + c.getHexString(); };

  // ---------------------------------------------------------------- casillas de caramelo (datos reales del juego)
  const DEPTH = 0.3, FACE = DEPTH + 0.1;
  const PAL = { ...COL, ...(LOOK.cols || {}) };                     // un escenario puede pedir su propia paleta de casillas
  inst(roundTile(0.9, 0.16, DEPTH, 0.05), std("#ffffff", { roughness: LOOK.tileRough }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x, -0.02, z); cc.set(satC(PAL[typeOf(n)])).multiplyScalar(LOOK.tileDark); return "#" + cc.getHexString(); });
  inst(roundTile(0.8, 0.14, 0.04, 0.03), std("#ffffff", { roughness: LOOK.faceRough }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x, FACE - 0.06, z); return satC(PAL[typeOf(n)]); });
  const gl = inst(new THREE.CircleGeometry(0.14, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: LOOK.glint ?? 0.32, depthWrite: false }), cells, (o, n) => { const [x, z] = cellXZ(n); o.position.set(x - 0.24, FACE + 0.05, z - 0.24); o.scale.set(1.3, 1, 0.55); o.rotation.y = 0.6; }, false);
  gl.receiveShadow = false;
  // números e íconos (un solo atlas, una sola malla)
  {
    const C = 16, S = 128, rows = Math.ceil((FIN + 1) / C), cv = document.createElement("canvas"); cv.width = C * S; cv.height = rows * S;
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
    inst(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8).rotateZ(Math.PI / 2), std("#ffe0b0", { roughness: 0.8 }), L, (o, n) => { const [x1, z1] = cellXZ(n), [x2, z2] = cellXZ(n + 1); o.position.set((x1 + x2) / 2, FACE * 0.4 * 0.55, (z1 + z2) / 2); o.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), 0); }, false); }

  // ---------------------------------------------------------------- escaleras de bambú (todas en una sola malla)
  const ladderArc = (a, b) => { const [x1, z1] = cellXZ(a), [x2, z2] = cellXZ(b); return 0.9 + Math.hypot(x2 - x1, z2 - z1) * 0.15; };
  {
    const rails = [], rungs = [];
    for (const [a, b] of ESCALERAS) {
      if (!P[a] || !P[b]) continue;
      const [x1, z1] = cellXZ(a), [x2, z2] = cellXZ(b), y = FACE + 0.05;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, y, z1), new THREE.Vector3((x1 + x2) / 2, y + ladderArc(a, b), (z1 + z2) / 2), new THREE.Vector3(x2, y, z2));
      const side = new THREE.Vector3(-(z2 - z1), 0, x2 - x1).normalize().multiplyScalar(0.17);
      for (const s of [1, -1]) { const pts = curve.getPoints(30).map((p) => p.clone().addScaledVector(side, s)); rails.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), built === 1 ? 20 : 36, 0.05, built === 1 ? 4 : 6)); }
      const steps = Math.max(5, Math.round(curve.getLength() / 0.24)); for (let i = 1; i < steps; i++) rungs.push([curve, i / steps]);
    }
    if (rails.length) { const m = new THREE.Mesh(merge(rails), std(LOOK.rail, { roughness: 0.7 })); m.castShadow = QB.shadows; scene.add(m); }
    inst(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 5).rotateZ(Math.PI / 2), std("#ffffff", { roughness: 0.75 }), rungs, (o, [c, t], i) => { const p = c.getPoint(t); o.position.copy(p); o.lookAt(p.clone().add(c.getTangent(t))); return i % 2 ? LOOK.rungs[0] : LOOK.rungs[1]; });
  }

  // ---------------------------------------------------------------- túneles (tubos unidos en una malla, bocas instanciadas)
  function label(text, w, color, bg = "#1a1208") {
    const cv = document.createElement("canvas"), fs = 40; const g0 = cv.getContext("2d"); g0.font = `${fs}px "Archivo Black",sans-serif`;
    const tw = Math.ceil(g0.measureText(text).width) + 50; cv.width = tw; cv.height = 70;
    const g = cv.getContext("2d"); g.fillStyle = bg; g.strokeStyle = color; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(3, 3, tw - 6, 64, 32) : g.rect(3, 3, tw - 6, 64); g.fill(); g.stroke();
    g.font = `${fs}px "Archivo Black",sans-serif`; g.fillStyle = "#fff3dc"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, tw / 2, 37);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); sp.scale.set(w, w * 70 / tw, 1); sp.renderOrder = 5; return sp;
  }
  {
    const tubes = [], mouths = [];
    CONDUCTOS.forEach(([a, b, cost], i) => {
      const spot = TUNNEL_SPOTS[`${a}-${b}`], col = (spot && spot.color) || TUNNEL_COLORS[i % TUNNEL_COLORS.length];
      const pin = spot && spot.in ? toW(...spot.in) : cellXZ(a), pout = spot && spot.out ? toW(...spot.out) : cellXZ(b);
      const y1 = hfn(pin[0], pin[1]) + 0.12, y2 = hfn(pout[0], pout[1]) + 0.12;
      const p1 = new THREE.Vector3(pin[0], y1, pin[1]), p2 = new THREE.Vector3(pout[0], y2, pout[1]);
      tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p1, new THREE.Vector3(p1.x + 0.2, -1.5, p1.z), new THREE.Vector3((p1.x + p2.x) / 2, -1.9, (p1.z + p2.z) / 2), new THREE.Vector3(p2.x + 0.2, -1.5, p2.z), p2]), built === 1 ? 24 : 48, 0.13, 8));
      for (const [p, txt] of [[p1, `🚇 ${a} → ${b} · ${cost}$`], [p2, `túnel de ${a}`]]) { mouths.push([p, col]); const lb = label(txt, 1.15, col); lb.position.copy(p).add(new THREE.Vector3(0, 0.75, -0.1)); scene.add(lb); }
    });
    if (tubes.length) scene.add(new THREE.Mesh(merge(tubes), std("#7a4a24", { roughness: 0.5 })));
    inst(new THREE.TorusGeometry(0.24, 0.08, 8, 20).rotateX(-Math.PI / 2), std("#ffffff", { emissive: "#222222" }), mouths, (o, [p, c]) => { o.position.copy(p).add(new THREE.Vector3(0, 0.12, 0)); return c; });
    inst(new THREE.CircleGeometry(0.17, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#120a04" }), mouths, (o, [p]) => { o.position.copy(p).add(new THREE.Vector3(0, 0.11, 0)); }, false);
  }

  // ---------------------------------------------------------------- mazos de tarjetas y preguntas en medio coco
  const shellM = std("#6b3e1f", { roughness: 0.95, side: THREE.DoubleSide });
  for (const [x, z, kd] of decks) {
    const y0 = hfn(x, z);
    const half = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellM); half.position.set(x, y0 + 0.7, z); half.castShadow = QB.shadows; scene.add(half);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 28), std("#f4ead6", { roughness: 0.5 })); rim.rotation.x = -Math.PI / 2; rim.position.set(x, y0 + 0.7, z); scene.add(rim);
    const cd = kd === "T" ? ["#7a4fd8", "#ffe14d", "🃏"] : ["#2f6fd8", "#ffe14d", "❓"];
    const cards = inst(new THREE.BoxGeometry(0.7, 0.03, 0.95), std("#ffffff", { roughness: 0.5 }), [0, 1, 2, 3, 4, 5, 6], (o, i) => { o.position.set(x, y0 + 0.72 + i * 0.032, z); o.rotation.y = 0.3 + (hash(i, 3) - 0.5) * 0.25; return i % 2 ? cd[1] : cd[0]; });
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 170; const x2 = cv.getContext("2d"); x2.fillStyle = cd[0]; x2.fillRect(0, 0, 128, 170); x2.strokeStyle = cd[1]; x2.lineWidth = 10; x2.strokeRect(6, 6, 116, 158); x2.font = `70px ${EMO}`; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.fillText(cd[2], 64, 88);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); top.rotation.set(-Math.PI / 2, 0, 0.3); top.position.set(x, y0 + 0.72 + 7 * 0.032 + 0.002, z); scene.add(top);
    const lb = label(kd === "T" ? "TARJETAS" : "PREGUNTAS", 1.5, "#f3d877", kd === "T" ? "#3e1f80" : "#183c80"); lb.position.set(x, y0 + 0.35, z + 1.05); scene.add(lb);
    void cards;
  }

  // ---------------------------------------------------------------- META: copa dorada brillante sobre la casilla final
  // (oro con reflejo propio para brillar en cualquier escenario, halo que late, destellos alrededor; gira despacio)
  if (P[FIN]) {
    const [fx, fz] = cellXZ(FIN), cup = new THREE.Group();
    const ec = document.createElement("canvas"); ec.width = 128; ec.height = 64; const eg = ec.getContext("2d");
    const gr = eg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#fffdf2"); gr.addColorStop(0.3, "#ffdf70"); gr.addColorStop(0.47, "#fffbe6"); gr.addColorStop(0.56, "#c88a14"); gr.addColorStop(0.8, "#6a4206"); gr.addColorStop(1, "#2a1a02");
    eg.fillStyle = gr; eg.fillRect(0, 0, 128, 64); eg.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 6; i++) eg.fillRect(i * 22 + 4, 8, 6, 20);
    const envT = new THREE.CanvasTexture(ec); envT.mapping = THREE.EquirectangularReflectionMapping; envT.colorSpace = THREE.SRGBColorSpace;
    const gold = new THREE.MeshStandardMaterial({ color: "#ffc82e", metalness: 1, roughness: 0.18, envMap: envT, envMapIntensity: 1.7, emissive: "#7a4c00", emissiveIntensity: 0.45 });
    const prof = [[0, 0], [0.3, 0], [0.31, 0.04], [0.24, 0.08], [0.2, 0.13], [0.08, 0.17], [0.05, 0.3], [0.08, 0.37], [0.13, 0.42], [0.27, 0.54], [0.34, 0.72], [0.37, 0.9], [0.34, 0.91], [0.31, 0.76], [0.25, 0.6], [0.02, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
    cup.add(new THREE.Mesh(new THREE.LatheGeometry(prof, built === 1 ? 20 : 32), gold));
    for (const sd of [1, -1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 18, Math.PI * 1.15), gold); h.position.set(sd * 0.33, 0.69, 0); h.rotation.z = sd > 0 ? -Math.PI * 0.575 : Math.PI * 0.425; cup.add(h); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: "#fff6c0", toneMapped: false })); star.position.set(0, 0.32, 0.075); star.scale.set(1, 1.3, 0.4); cup.add(star);
    cup.traverse((o) => { if (o.isMesh) o.castShadow = QB.shadows; });
    const gc = document.createElement("canvas"); gc.width = gc.height = 64; const gg = gc.getContext("2d"), rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,240,170,.95)"); rg.addColorStop(0.35, "rgba(255,200,60,.45)"); rg.addColorStop(1, "rgba(255,180,0,0)"); gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
    const glowT = new THREE.CanvasTexture(gc); glowT.colorSpace = THREE.SRGBColorSpace;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8 }));
    halo.scale.setScalar(1.7); halo.position.set(fx, FACE + 0.45, fz); halo.renderOrder = 3; scene.add(halo);
    const SN = 10, sp = new Float32Array(SN * 3), sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowT, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: "#fff4b0" }));
    sparks.frustumCulled = false; sparks.renderOrder = 4; scene.add(sparks);
    cup.position.set(fx, FACE + 0.02, fz); cup.scale.setScalar(0.85); scene.add(cup);
    disposables.push(envT, glowT);
    anims.push((t) => {
      cup.rotation.y = t * 0.8; cup.position.y = FACE + 0.02 + Math.sin(t * 2) * 0.03;
      halo.material.opacity = 0.6 + Math.sin(t * 3) * 0.25; halo.scale.setScalar(1.55 + Math.sin(t * 3) * 0.18);
      for (let i = 0; i < SN; i++) { const a = t * 0.9 + (i / SN) * Math.PI * 2, r = 0.42 + Math.sin(t * 2 + i) * 0.06; sp[i * 3] = fx + Math.cos(a) * r; sp[i * 3 + 1] = FACE + 0.3 + ((t * 0.35 + i * 0.37) % 1) * 0.7; sp[i * 3 + 2] = fz + Math.sin(a) * r; }
      sg.attributes.position.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------- ALCABALAS: garita + barrera + guardia en cada casilla "pierdes dinero"
  // Todo instanciado (≈11 llamadas de dibujo para las 15 alcabalas). Se colocan en el hueco libre más cercano
  // a su casilla para no tapar números; la barrera se levanta cuando alguien cae ahí (W3.alcabala(casilla)).
  const tolls = [];
  {
    const taken = [];
    for (const n of cells) {
      if (typeOf(n) !== "minus") continue;
      const [cx, cz] = cellXZ(n); let best = null, bd = -1;
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        for (const r of [0.66, 0.78]) {
          const x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r;
          let d = k.distPath(x, z);
          if (nearRes(x, z) || taken.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 0.7)) d -= 1;
          if (z > cz) d += 0.02;                     // por delante se ve mejor desde la cámara
          if (d > bd) { bd = d; best = [x, z]; }
        }
      }
      taken.push(best);
      const [x, z] = best, face = Math.atan2(cx - x, cz - z);
      tolls.push({ n, x, z, y: Math.max(hfn(x, z), -0.05), face, pol: tolls.length % 2 === 0, sc: bd > 0.18 ? 1 : 0.8, t0: -99 });
    }
  }
  const tollArm = [];
  if (tolls.length) {
    const L = (t, lx, ly, lz) => { const c = Math.cos(t.face), sn = Math.sin(t.face); return [t.x + (lx * c + lz * sn) * t.sc, t.y + ly * t.sc, t.z + (-lx * sn + lz * c) * t.sc]; };
    const put = (o, t, lx, ly, lz) => { const [x, y, z] = L(t, lx, ly, lz); o.position.set(x, y, z); o.rotation.y = t.face; o.scale.setScalar(t.sc); };
    // garitas, postes y autoridades horneados en una sola pieza estática (2–4 llamadas de dibujo en total).
    // Se alternan policías y guardias nacionales, con poses y tonos de piel distintos; unos en la garita, otros junto a la casilla.
    const POSES = ["vigila", "saluda", "revisa", "senala"], SKIN = ["#c98b5a", "#8a5a3a", "#e0b08a", "#a8704a"];
    const bk = new Baker();
    tolls.forEach((t, i) => {
      const kind = t.pol ? "police" : "gn";
      const at = (lx, lz, ry = 0, s = 1) => { const [x, y, z] = L(t, lx, 0, lz); bk.at(x, y, z, t.face + ry, t.sc * s); };
      at(-0.08, 0); booth(bk, kind, i);
      at(0.04, 0.1); bk.add(new THREE.CylinderGeometry(0.03, 0.035, 0.26, 6).translate(0, 0.13, 0), "#e8e8e8", { mat: "g" }); bk.add(new THREE.BoxGeometry(0.08, 0.03, 0.08), "#9a958a", { y: 0.015 });
      if (i % 3 === 0) { at(-0.16, 0.17, 0, 1.15); officer(bk, kind, "vigila", SKIN[i % 4]); }            // en la puerta de la garita
      else { at(0.17, -0.06, -0.5, 1.2); officer(bk, kind, POSES[i % 4], SKIN[(i + 1) % 4]); }                 // junto a la casilla
      if (i % 4 === 1) { at(-0.38, 0.08, 0.7, 1.15); officer(bk, kind === "gn" ? "police" : "gn", "revisa", SKIN[(i + 2) % 4]); } // a veces una pareja mixta
    });
    bk.reset();
    const tollMesh = bk.build(); tollMesh.traverse((o) => { if (o.isMesh) { o.castShadow = QB.shadows; o.receiveShadow = QB.shadows; } }); scene.add(tollMesh);
    // brazo de la barrera a rayas (textura pequeña compartida); se anima solo cuando hay evento
    const sv = document.createElement("canvas"); sv.width = 64; sv.height = 8; const sg = sv.getContext("2d");
    for (let i = 0; i < 8; i++) { sg.fillStyle = i % 2 ? "#ffffff" : "#d8261e"; sg.fillRect(i * 8, 0, 8, 8); }
    const stx = new THREE.CanvasTexture(sv); stx.colorSpace = THREE.SRGBColorSpace;
    const arm = inst(new THREE.BoxGeometry(0.5, 0.028, 0.028).translate(0.25, 0, 0), new THREE.MeshLambertMaterial({ map: stx }), tolls, (o, t) => putArm(o, t, 0), false);
    function putArm(o, t, lift) { const [x, y, z] = L(t, 0.04, 0.24, 0.1); o.position.set(x, y, z); o.rotation.set(0, t.face, lift, "YXZ"); o.scale.setScalar(t.sc); }
    tollArm.push(arm, putArm);
    // luces de la garita (roja / azul) que parpadean; un solo material por color
    const lr = new THREE.MeshBasicMaterial({ color: "#ff2a2a", toneMapped: false }), lb = new THREE.MeshBasicMaterial({ color: "#2a6aff", toneMapped: false });
    const bulb = new THREE.SphereGeometry(0.03, 6, 4);
    inst(bulb, lr, tolls, (o, t) => put(o, t, -0.26, 0.51, 0), false);
    inst(bulb, lb, tolls, (o, t) => put(o, t, -0.06, 0.51, 0), false);
    // letrero "ALCABALA" (una sola textura, sprites con prueba de profundidad)
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d");
    g.fillStyle = "#1a1208"; g.strokeStyle = "#ffd23d"; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(3, 3, 250, 58, 14) : g.rect(3, 3, 250, 58); g.fill(); g.stroke();
    g.font = '36px "Archivo Black",sans-serif'; g.fillStyle = "#fff3dc"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ALCABALA", 128, 35);
    const stex = new THREE.CanvasTexture(cv); stex.colorSpace = THREE.SRGBColorSpace;
    const smat = new THREE.SpriteMaterial({ map: stex, toneMapped: false });
    for (const t of tolls) { const sp = new THREE.Sprite(smat); const [x, y, z] = L(t, -0.16, 0.68, 0); sp.position.set(x, y, z); sp.scale.set(0.5 * t.sc, 0.125 * t.sc, 1); scene.add(sp); }
    anims.push((tm) => {
      const on = Math.floor(tm * 2.2) % 2 === 0, hot = tolls.some((t) => tm - t.t0 < 2.4);
      const k2 = hot ? Math.floor(tm * 8) % 2 === 0 : on;
      lr.color.set(k2 ? "#ff3a2a" : "#4a0a08"); lb.color.set(k2 ? "#10204a" : "#3a7aff");
      let moved = false;
      tolls.forEach((t, i) => {
        const e = tm - t.t0; if (e < 0 || e > 2.6) { if (t.up) { t.up = 0; putArm(o3, t, 0); o3.updateMatrix(); arm.setMatrixAt(i, o3.matrix); moved = true; } return; }
        const lift = e < 0.35 ? (e / 0.35) * 1.25 : e < 1.9 ? 1.25 : e < 2.4 ? 1.25 * (1 - (e - 1.9) / 0.5) : 0;
        t.up = 1; putArm(o3, t, lift); o3.updateMatrix(); arm.setMatrixAt(i, o3.matrix); moved = true;
      });
      if (moved) arm.instanceMatrix.needsUpdate = true;
    });
  }
  // levanta la barrera de la alcabala de esa casilla (solo visual)
  const alcabala = (n) => { const t = tolls.find((q) => q.n === n); if (t) { t.t0 = uTime.value; dirty = true; } return !!t; };

  // ---------------------------------------------------------------- FICHAS y BOOSTERS 3D
  // La partida sigue moviendo sus fichas/efectos SVG como siempre (lógica intacta); aquí cada uno
  // tiene su modelo 3D que copia posición, salto, giro y opacidad en cada cuadro. Sin WebGL se ven los SVG.
  const live = new Map(), seen = new Set();
  let provider = null;
  const shCv = document.createElement("canvas"); shCv.width = shCv.height = 64;
  { const g = shCv.getContext("2d"), rg = g.createRadialGradient(32, 32, 1, 32, 32, 31); rg.addColorStop(0, "rgba(0,0,0,.6)"); rg.addColorStop(0.6, "rgba(0,0,0,.25)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); }
  const shTex = new THREE.CanvasTexture(shCv), shGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  disposables.push(shTex, shGeo, shMat);
  // anillo dorado de la ficha que tiene el turno (uno solo, reutilizado)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 40), new THREE.MeshBasicMaterial({ color: "#ffe36a", toneMapped: false, transparent: true, opacity: 0.9 }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff2a0", toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false })); ring2.visible = false; scene.add(ring2);
  const lerpA = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };
  const M = sharedMats();
  function spawn(it) {
    let obj;
    if (it.kind === "pawn") obj = it.pawn && it.pawn.id === "custom" && it.pawn.img ? customPawn(it.pawn.img) : makeModel(pawnKey(it.pawn));
    else obj = makeModel("b:" + it.kind + (it.finish ? "@" + it.finish : ""));
    obj.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    const shadow = new THREE.Mesh(shGeo, shMat);
    scene.add(obj, shadow);
    const [x, z] = toW(it.x, it.y);
    return { gv: glbVersion(), obj, shadow, uid: it.uid, kind: it.kind, h: 0, land: -9, yaw: it.kind === "pawn" ? 0 : 0, px: x, pz: z, react: null, burnt: false };
  }
  function kill(e) { scene.remove(e.obj, e.shadow); if (e.obj.userData.own) e.obj.userData.own.forEach((d) => d.dispose()); }
  function setBurnt(e, on) { e.burnt = on; e.obj.traverse((o) => { if (o.isMesh && o.userData.mat) o.material = on ? M.burnt : M[o.userData.mat]; }); }
  let activeE = null;
  function sync(t) {
    if (!provider) return;
    let list; try { list = provider(); } catch { return; }
    seen.clear(); activeE = null;
    for (const it of list) {
      let e = live.get(it.key);
      if (e && (e.sig !== it.sig || (e.kind === "pawn" && e.gv !== glbVersion()))) { kill(e); e = null; }   // si llegó un modelo .glb nuevo, la ficha se rehace
      if (!e) { e = spawn(it); e.sig = it.sig; live.set(it.key, e); }
      seen.add(it.key);
      const [wx, wz] = toW(it.x, it.y), h = Math.max(0, it.lift || 0) / U * 0.85, S = it.scale || 0.6;
      if (e.h > 0.06 && h < 0.004) e.land = t;
      const dx = wx - e.px, dz = wz - e.pz;
      if (it.heading != null) e.yaw = it.heading;
      else if (it.kind === "pawn") e.yaw = Math.hypot(dx, dz) > 0.004 ? lerpA(e.yaw, Math.atan2(dx, dz), 0.3) : lerpA(e.yaw, 0, 0.06);
      e.px = wx; e.pz = wz; e.h = h;
      let sy = 1, sxz = 1, up = 0, ry = 0, rz = -(it.spin || 0) * Math.PI / 180, rx = 0;
      const lt = t - e.land; if (lt < 0.38) { const k = Math.sin((lt / 0.38) * Math.PI); sy = 1 - k * 0.2; sxz = 1 + k * 0.1; }   // aterrizaje
      if (h > 0.02) { sy = 1.07; sxz = 0.96; rx = Math.min(0.35, h * 0.6); }                                                   // en el aire se estira e inclina
      if (it.active && h < 0.01) up = Math.abs(Math.sin(t * 3.2)) * 0.035;
      if (e.react) {
        const rt = t - e.react.t0;
        if (rt > 1) e.react = null;
        else if (e.react.type === "win") { up += Math.abs(Math.sin(rt * Math.PI * 2)) * 0.28 * (1 - rt); ry = rt * Math.PI * 2; }
        else if (e.react.type === "dolor") { const k = Math.min(1, rt / 0.25); rx -= Math.sin(k * Math.PI) * 0.5 * (1 - rt); up += Math.sin(Math.min(1, rt / 0.35) * Math.PI) * 0.12; sy *= 1 - 0.18 * Math.sin(Math.min(1, rt * 3) * Math.PI); rz += Math.sin(rt * 18) * 0.12 * (1 - rt); }   // ¡qué dolor!: se echa atrás y se encoge
        else if (e.react.type === "enfado") { sy *= 1 + Math.sin(rt * 26) * 0.06 * (1 - rt); rz += Math.sin(rt * 40) * 0.1 * (1 - rt); up += Math.abs(Math.sin(rt * 14)) * 0.04 * (1 - rt); }                                   // ¡enfado!: tiembla de rabia
        else { rz += Math.sin(rt * 28) * 0.22 * (1 - rt); sy *= 1 - 0.1 * Math.sin(Math.min(1, rt * 2) * Math.PI); }
      }
      const o = e.obj;
      o.position.set(wx, TOP_Y + h + up, wz);
      o.rotation.set(rx, e.yaw + ry, rz, "YXZ");
      o.scale.set(S * sxz * (it.sc || 1), S * sy * (it.sc || 1), S * sxz * (it.sc || 1));
      o.visible = (it.op ?? 1) > 0.05;
      e.shadow.visible = o.visible;
      e.shadow.position.set(wx, TOP_Y + 0.006, wz); e.shadow.scale.setScalar(S * (it.kind === "pawn" ? 1.05 : 0.9) / (1 + h * 1.2));
      if (!!it.burnt !== e.burnt) setBurnt(e, !!it.burnt);
      const ud = o.userData;
      if (ud.legs) { const mv = Math.hypot(dx, dz) > 0.0005; ud.legs.forEach((l, i) => { l.rotation.x = mv ? Math.sin(t * 22 + (i % 2) * Math.PI + Math.floor(i / 2)) * 0.55 : 0; }); if (ud.loot) ud.loot.visible = !!it.loot; }
      if (it.active) activeE = e;
      // estela personalizada de la ficha (fuego / energía) solo mientras se mueve
      if (it.trail && o.visible) { const mv = Math.hypot(dx, dz) > 0.002 || h > 0.02; if (mv && t - (e.lastTrail || 0) > 0.03) { e.lastTrail = t; PF.trail(it.trail, wx, TOP_Y + h + 0.05 * S, wz, S); } }
      if (it.kind === "pawn") e.top = TOP_Y + h + up + S * 1.05;
    }
    for (const [k, e] of live) if (!seen.has(k)) { kill(e); live.delete(k); }
    // anillo del turno
    ring.visible = ring2.visible = !!activeE && activeE.obj.visible;
    if (activeE) { const s = (activeE.obj.scale.x || 0.6) * 1.05; ring.position.set(activeE.px, TOP_Y + 0.02, activeE.pz); ring.scale.setScalar(s); ring.rotation.z = t * 1.6; ring2.position.copy(ring.position); ring2.scale.setScalar(s * (1 + (t * 0.9 % 1) * 0.5)); ring2.material.opacity = 0.35 * (1 - (t * 0.9 % 1)); }
  }
  anims.push(sync);

  // reacción breve de una ficha (gana / pierde)
  const PF = createParticles(THREE, scene, anims, disposables, () => TIERS[level].fx);
  const react = (uid, type) => {
    for (const e of live.values()) if (e.kind === "pawn" && e.uid === uid) {
      e.react = { type, t0: uTime.value };
      const s = e.obj.scale.x || 0.5, top = e.top || TOP_Y + s;
      if (type === "dolor") PF.stars(e.px, top, e.pz, s);       // estrellitas girando sobre la cabeza
      if (type === "enfado") PF.anger(e.px, top, e.pz, s);      // vapor y símbolo de enojo
    }
  };
  // efectos sociales sobre la ficha de un jugador (no cambian nada de la partida)
  const social = (kind, uid) => {
    let e = null; for (const x of live.values()) if (x.kind === "pawn" && x.uid === uid) e = x;
    if (!e) return false;
    if (kind === "fuegos") PF.fireworks(e.px, TOP_Y, e.pz, flash);
    if (kind === "cocos") cocoRain(e.px, e.pz);
    dirty = true; return true;
  };
  // luz para los fuegos artificiales: existe desde el principio (apagada) para no recompilar sombreadores al usarla
  const flashL = new THREE.PointLight("#ffd9a0", 0, 4.5, 2); flashL.position.set(0, -10, 0); scene.add(flashL);
  let flashT = -9;
  function flash(x, y, z, col) { flashL.position.set(x, y, z); flashL.color.set(col); flashT = uTime.value; }
  anims.push((t) => { const k = t - flashT; flashL.intensity = k < 0.5 ? (1 - k / 0.5) * 2.2 : 0; });
  // lluvia de cocos 3D: caen con trayectorias distintas, rebotan una vez y levantan polvo
  const rain = [];
  function cocoRain(x, z) {
    const n = TIERS[level].fx < 0.5 ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const c = makeModel("b:coco"); c.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      const a = Math.random() * Math.PI * 2, r = 0.2 + Math.random() * 0.75;
      const it = { o: c, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r * 0.8, y: TOP_Y + 2.6 + Math.random() * 1.6, vy: -0.5 - Math.random(), vx: (Math.random() - 0.5) * 0.6, vz: (Math.random() - 0.5) * 0.4, s: 0.28 + Math.random() * 0.14, bounced: 0, t0: uTime.value + i * 0.12, spin: (Math.random() - 0.5) * 9 };
      c.scale.setScalar(it.s); c.visible = false; scene.add(c); rain.push(it);
    }
  }
  let rainLast = 0;
  anims.push((t) => {
    const dt = Math.min(0.05, t - rainLast); rainLast = t;
    for (let i = rain.length - 1; i >= 0; i--) {
      const r = rain[i]; if (t < r.t0) continue;
      r.o.visible = true;
      r.vy -= 9.8 * dt; r.y += r.vy * dt; r.x += r.vx * dt; r.z += r.vz * dt;
      if (r.y < TOP_Y && r.vy < 0) { r.y = TOP_Y; if (r.bounced++ < 1) { r.vy = -r.vy * 0.38; PF.dust(r.x, TOP_Y, r.z); } else { r.vy = 0; r.vx *= 0.9; r.vz *= 0.9; } }
      r.o.position.set(r.x, r.y, r.z); r.o.rotation.x += r.spin * dt; r.o.rotation.z += r.spin * 0.6 * dt;
      const age = t - r.t0;
      if (age > 2.2) r.o.scale.setScalar(r.s * Math.max(0.001, 1 - (age - 2.2) / 0.4));
      if (age > 2.6) { scene.remove(r.o); rain.splice(i, 1); }
    }
  });
  // proyectiles 3D: medios cocos que recorren su fila y su columna girando sobre su eje
  let projObjs = [];
  function setProjs(lanes) {
    projObjs.forEach((p) => scene.remove(p.o)); projObjs = [];
    (lanes || []).forEach((L) => { for (let k = 0; k < 3; k++) { const o = makeModel("b:coquito" + (L.finish ? "@" + L.finish : "")); o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); o.scale.setScalar(0.42); scene.add(o); projObjs.push({ o, L, off: k / 3 }); } });
    dirty = true;
  }
  anims.push((t) => {
    for (const p of projObjs) {
      const { x1, y1, x2, y2, dur } = p.L, k = ((t / dur) + p.off) % 1;
      const [ax, az] = toW(x1, y1), [bx, bz] = toW(x2, y2);
      p.o.position.set(ax + (bx - ax) * k, TOP_Y + 0.28 + Math.abs(Math.sin(k * Math.PI * 8)) * 0.08, az + (bz - az) * k);
      p.o.rotation.set(0, Math.atan2(bx - ax, bz - az) + Math.PI / 2, -t * 7, "YXZ");
    }
  });

  // activación de un booster: su modelo aparece en el tablero con una animación propia
  const pops = [];
  const burstMat = new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const burstGeo = new THREE.RingGeometry(0.4, 0.5, 36).rotateX(-Math.PI / 2);
  disposables.push(burstMat, burstGeo);
  function boosterPop(kind, bx, by, { color = "#fff2b0", ms = 1600, dir = null, finish = "" } = {}) {
    const [x, z] = toW(bx, by);
    const obj = makeModel("b:" + kind + (finish ? "@" + finish : "")); obj.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    const burst = new THREE.Mesh(burstGeo, burstMat.clone()); burst.material.color.set(color);
    burst.position.set(x, TOP_Y + 0.02, z);
    scene.add(obj, burst);
    const p = { obj, burst, kind, x, z, t0: uTime.value, dur: ms / 1000, dir };
    pops.push(p); dirty = true;
    return new Promise((res) => { p.res = res; });
  }
  const ease = (k) => 1 - Math.pow(1 - k, 3), back = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  anims.push((t) => {
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i], k = Math.min(1, (t - p.t0) / p.dur), o = p.obj;
      const pin = Math.min(1, k / 0.22), out = k > 0.8 ? (k - 0.8) / 0.2 : 0;
      let s = 0.75 * back(pin) * (1 - ease(out)), y = TOP_Y + 0.15 + ease(Math.min(1, k / 0.5)) * 0.55, ry = k * Math.PI * 2.2, rx = 0, rz = 0, ox = 0, oz = 0;
      switch (p.kind) {
        case "hongo": y = TOP_Y + Math.abs(Math.sin(k * Math.PI * 3)) * 0.35 * (1 - k); ry = 0; break;                 // brinca y se mete en la ficha
        case "escudo": y = TOP_Y + 0.35; ry = k * Math.PI; s *= 1 + out * 1.2; break;                                   // se planta y se expande
        case "estrella": ry = k * Math.PI * 6; y = TOP_Y + 0.2 + ease(k) * 0.9; break;                                  // gira rapidísimo hacia arriba
        case "iman": y = TOP_Y + 0.75; rz = Math.sin(k * 40) * 0.12; ry = 0; break;                                     // vibra atrayendo
        case "turbo": y = TOP_Y + 0.5; ry = 0.4; rz = -Math.sin(Math.min(1, k * 2) * Math.PI) * 0.7; break;              // se lo toma
        case "resortera": { y = TOP_Y + 0.35; ry = p.dir ?? 0; const pull = k < 0.5 ? k / 0.5 : 0; ox = -Math.sin(ry) * pull * 0.2; oz = -Math.cos(ry) * pull * 0.2; if (k > 0.5) { const f = ease((k - 0.5) / 0.5); ox = Math.sin(ry) * f * 1.6; oz = Math.cos(ry) * f * 1.6; } ry += Math.PI / 2; break; }
        case "proyectil": y = TOP_Y + 0.45; ry = Math.sin(k * 6) * 0.4; break;
        case "trampa": y = TOP_Y + 0.05 + (1 - pin) * 0.6; ry = k * 1.5; break;
        case "espejo": ry = k * Math.PI * 4; y = TOP_Y + 0.4; break;
        case "coquito": y = TOP_Y + 0.25 + Math.sin(k * Math.PI) * 0.5; rz = -k * 14; ry = 0; break;        // gira sobre su propio eje
      }
      o.position.set(p.x + ox, y, p.z + oz); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(0.001, s));
      p.burst.scale.setScalar(0.4 + ease(Math.min(1, k * 1.6)) * 1.6); p.burst.material.opacity = 0.9 * (1 - Math.min(1, k * 1.6));
      if (k >= 1) { scene.remove(o, p.burst); p.burst.material.dispose(); pops.splice(i, 1); p.res && p.res(); }
    }
  });

  // ---------------------------------------------------------------- calidad: aplicar un nivel sin reconstruir
  const lights = []; scene.traverse((o) => { if (o.isDirectionalLight) lights.push(o); });
  let fpsCap = TIERS[level].fps;
  function applyLevel(lv) {
    level = Math.max(1, Math.min(built, lv));
    const T = TIERS[level];
    renderer.setPixelRatio(T.pr()); renderer.setSize(W, H, false);
    decor.forEach((m) => { m.count = Math.max(1, Math.round(m.userData.full * T.density)); });
    birdMeshes.forEach((m) => { m.count = Math.max(1, Math.round(m.userData.full * T.birds)); });
    fxPoints.forEach((p) => p.geometry.setDrawRange(0, Math.round(p.userData.full * T.fx)));
    k.uWind.value = T.wind ? 1 : 0;
    waters.forEach((w) => { if (w && w.material && w.material.userData.amp) w.material.userData.amp.value = T.waves ? w.material.userData.amp0 : 0; });
    const sh = QB.shadows && T.shadows;
    if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; lights.forEach((l) => { l.castShadow = sh; }); scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); }); }
    renderer.shadowMap.needsUpdate = true;
    fpsCap = T.fps; dirty = true;
    onQuality && onQuality(T.name, !manual);
  }
  // la densidad inicial del escenario ya se construyó con el nivel inicial; ajustar contadores
  applyLevel(level);

  // ---------------------------------------------------------------- cámara
  const v3 = new THREE.Vector3();
  let target = new THREE.Vector3(), dist = 22, fitDist = 22, fitOff = 0.6;
  function placeCam() {
    camera.position.set(target.x, target.y + Math.sin(PITCH) * dist, target.z + Math.cos(PITCH) * dist);
    camera.lookAt(target); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  }
  function setSize(fullW, fullH, vp) {
    W = Math.max(1, fullW); H = Math.max(1, fullH); vpR = vp;
    renderer.setSize(W, H, false); canvas.style.width = W + "px"; canvas.style.height = H + "px";
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - (vp.x + vp.w / 2), H / 2 - (vp.y + vp.h / 2), W, H);
    camera.updateProjectionMatrix();
    const corners = [[-11.6, -8.8], [11.6, -8.8], [11.6, 8.8], [-11.6, 8.8]];
    const fits = () => corners.every(([x, z]) => { v3.set(x, TOP_Y, z).project(camera); const sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H; return sx >= vp.x - 2 && sx <= vp.x + vp.w + 2 && sy >= vp.y - 2 && sy <= vp.y + vp.h + 2; })
      // puntos extra que el escenario pide mostrar (p. ej. la cima de la montaña del fondo): solo deben quedar dentro por arriba
      && FIT_PTS.every(([x, y, z]) => { v3.set(x, y, z).project(camera); return (1 - v3.y) / 2 * H >= vp.y - 2; });
    const solve = (off) => { let lo = 6, hi = 80; for (let it = 0; it < 26; it++) { dist = (lo + hi) / 2; target.set(0, 0, off); placeCam(); if (fits()) hi = dist; else lo = dist; } return hi; };
    // con fondo, se corre el tablero hacia abajo lo necesario para que quepa la montaña sin achicarlo de más
    let best = solve(0.6), bestOff = 0.6;
    if (FIT_PTS.length) for (let off = 0.1; off >= -6; off -= 0.5) { const d = solve(off); if (d < best - 0.01) { best = d; bestOff = off; } }
    fitOff = bestOff; dist = best; let hi = best; target.set(0, 0, fitOff); placeCam();
    fitDist = hi; dirty = true;
  }
  function setView(cbx, cby, zoom) {
    const [wx, wz] = toW(cbx, cby), z = Math.max(1, zoom);
    target.set(wx, 0, wz + fitOff / z); dist = Math.max(3.2, fitDist / z);
    placeCam(); dirty = true;
  }
  function toLocal(bx, by) { const [x, z] = toW(bx, by); v3.set(x, TOP_Y, z).project(camera); return [(v3.x + 1) / 2 * W - vpR.x, (1 - v3.y) / 2 * H - vpR.y]; }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP_Y), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  function fromLocal(lx, ly) {
    ndc.set(((lx + vpR.x) / W) * 2 - 1, -(((ly + vpR.y) / H) * 2 - 1)); ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return [BW / 2, BH / 2];
    return fromW(hit.x, hit.z);
  }
  function homography() {
    const [cx, cy] = fromLocal(vpR.w / 2, vpR.h / 2), d = 300;
    const src = [[cx - d, cy - d], [cx + d, cy - d], [cx + d, cy + d], [cx - d, cy + d]], dst = src.map(([x, y]) => toLocal(x, y));
    const A = [], b = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    const h = solve(A, b); return h ? [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1] : null;
  }

  // ---------------------------------------------------------------- ciclo de dibujo + medición real de FPS
  const t0 = performance.now();
  let winStart = 0, winFrames = 0, bad = 0, good = 0, measuredFps = 0, renderMs = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || document.hidden) { winStart = 0; return; }
    const minGap = 1000 / fpsCap - 2;
    if (!dirty && now - last < minGap) return;
    if (dirty && now - last < 8) return;
    last = now; dirty = false;
    uTime.value = (now - t0) / 1000;
    for (let i = 0; i < anims.length; i++) anims[i](uTime.value);
    const r0 = performance.now(); renderer.render(scene, camera); renderMs = renderMs * 0.9 + (performance.now() - r0) * 0.1;
    // ventanas de 2 s: si no se sostiene el objetivo se baja de nivel; si sobra se vuelve a subir (hasta el nivel construido)
    if (!winStart) { winStart = now; winFrames = 0; return; }
    winFrames++;
    if (now - winStart >= 2000) {
      measuredFps = (winFrames * 1000) / (now - winStart); winStart = now; winFrames = 0;
      if (manual) {
        // calidad elegida a mano: no se quitan efectos, pero si los FPS caen se baja la resolución (y se recupera si sobra)
        const target = TIERS[level].fps, cur = renderer.getPixelRatio();
        if (measuredFps < target * 0.75 && cur > 1) { bad++; if (bad >= 2) { bad = 0; renderer.setPixelRatio(Math.max(1, cur - 0.25)); renderer.setSize(W, H, false); dirty = true; } }
        else if (measuredFps >= target * 0.97 && cur < TIERS[level].pr()) { good++; if (good >= 8) { good = 0; renderer.setPixelRatio(Math.min(TIERS[level].pr(), cur + 0.25)); renderer.setSize(W, H, false); dirty = true; } }
        else { bad = 0; good = 0; }
      } else {
        const target = TIERS[level].fps;
        if (measuredFps < target * 0.78) { bad++; good = 0; if (bad >= 2) { bad = 0; const cur = renderer.getPixelRatio(); if (level > 1) applyLevel(level - 1); else if (cur > 1) { renderer.setPixelRatio(Math.max(1, cur - 0.25)); renderer.setSize(W, H, false); dirty = true; } } }   // ya en bajo: solo baja la resolución, nunca de 1
        else if (measuredFps >= target * 0.95 && level < built) { good++; bad = 0; if (good >= 5) { good = 0; applyLevel(level + 1); } }
        else { bad = 0; good = 0; }
      }
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    canvas, biome: biomeId, ladderArc, sky: biome.sky, alcabala, react, boosterPop, social, setProjs,
    setProxies(fn) { provider = fn; dirty = true; },
    get quality() { return TIERS[level].name; },
    setSize, setView, toLocal, fromLocal, homography,
    render() { if (!lost) { dirty = false; renderer.render(scene, camera); } },
    invalidate() { dirty = true; },
    setLevel(name) { const lv = LEVEL[name]; if (lv) applyLevel(lv); },
    stats() { const i = renderer.info; return { biome: biomeId, quality: TIERS[level].name, built: TIERS[built].name, fps: Math.round(measuredFps), renderMs: +renderMs.toFixed(2), calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures }; },
    get lost() { return lost; },
    dispose() {
      if (disposed) return; disposed = true;
      cancelAnimationFrame(raf);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      disposables.forEach((d) => d.dispose && d.dispose());
      anims.length = 0;
      renderer.renderLists.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch {} canvas.remove();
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
