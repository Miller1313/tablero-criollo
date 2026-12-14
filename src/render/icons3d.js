// ============================================================================
// Íconos 3D: cada ficha, personaje y booster (con su acabado) se renderiza UNA vez
// como modelo 3D real en un lienzo pequeño fuera de pantalla y se guarda como imagen.
// Así el arsenal, la mochila y los menús muestran el modelo 3D sin tener una escena
// WebGL viva por cada botón. El renderizador se crea solo cuando hay trabajo y se
// libera a los pocos segundos. Sin WebGL quedan los dibujos originales de respaldo.
// ============================================================================
const cache = new Map();
const queue = [];
const queued = new Set();
let started = false, dead = false, running = false;
const listeners = new Set();
export const icons3dReady = () => started && !queue.length && !running;
export function onIcons3d(f) { listeners.add(f); return () => listeners.delete(f); }

// devuelve la imagen si ya existe; si no, la encarga (y aparecerá sola en los elementos [data-i3=key])
export function icon3d(key) {
  const u = cache.get(key);
  if (u || dead) return u;
  want(key);
  return undefined;
}
export function want(key) {
  if (dead || cache.has(key) || queued.has(key)) return;
  queued.add(key); queue.push(key);
  if (started) kick();
}
export function startIcons3d() {
  if (started) return;
  started = true;
  (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(async () => {
    try {
      const { ALL_PIECES } = await import("./models3d.js");
      const { BOOSTER_KEYS } = await import("../data/board.js");
      // los boosters primero (los usa la partida) y luego todas las fichas
      [...BOOSTER_KEYS.map((k) => "b:" + k), ...ALL_PIECES].forEach((k) => { if (!queued.has(k) && !cache.has(k)) { queued.add(k); queue.unshift(k); } });
      BOOSTER_KEYS.forEach((k) => { const i = queue.indexOf("b:" + k); if (i > 0) { queue.splice(i, 1); queue.unshift("b:" + k); } });
    } catch {}
    kick();
  }, { timeout: 1500 });
}

let R = null, idleT = 0;
async function kick() {
  if (running || dead || !queue.length) return;
  running = true;
  try {
    if (!R) R = await makeRenderer();
    if (!R) { dead = true; running = false; return; }
    const { makeModel, glbReady } = await import("./models3d.js");
    await Promise.race([glbReady, new Promise((r) => setTimeout(r, 6000))]);   // esperar las fichas .glb del usuario
    let n = 0;
    while (queue.length) {
      const k = queue.shift();
      try { const u = R.shot(makeModel(k), k); cache.set(k, u); swap(k, u); } catch {}
      queued.delete(k);
      if (++n % 5 === 0) await new Promise((r) => setTimeout(r, 0)); // no trabar la interfaz
    }
  } catch { dead = true; }
  running = false;
  listeners.forEach((f) => { try { f(); } catch {} });
  clearTimeout(idleT);
  idleT = setTimeout(() => { if (!running && R) { R.dispose(); R = null; } }, 4000);   // libera el contexto WebGL
}
function swap(k, u) {
  document.querySelectorAll(`[data-i3="${CSS.escape(k)}"]`).forEach((el) => { el.innerHTML = `<img src="${u}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">`; });
}

async function makeRenderer() {
  const THREE = await import("three");
  const S = 160;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = S;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: "low-power" }); }
  catch { return null; }
  renderer.useLegacyLights = true; renderer.setPixelRatio(1); renderer.setSize(S, S, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#fff6e0", "#5a4a3a", 0.75));
  const key = new THREE.DirectionalLight("#ffffff", 1.35); key.position.set(2.5, 4, 3.5); scene.add(key);
  const rim = new THREE.DirectionalLight("#bfe0ff", 0.7); rim.position.set(-3, 2, -2.5); scene.add(rim);
  const sh = document.createElement("canvas"); sh.width = sh.height = 64; const g = sh.getContext("2d"); const rg = g.createRadialGradient(32, 32, 2, 32, 32, 31); rg.addColorStop(0, "rgba(0,0,0,.55)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const shTex = new THREE.CanvasTexture(sh);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const box = new THREE.Box3(), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  return {
    shot(m, k) {
      if (k.startsWith("b:bachaquero")) { m.rotation.y = -1.05; if (m.userData.loot) m.remove(m.userData.loot); } else if (k.startsWith("b:")) m.rotation.y = -0.45; else m.rotation.y = -0.5;
      scene.add(m);
      box.setFromObject(m); box.getSize(size); box.getCenter(ctr);
      shadow.position.set(ctr.x, box.min.y + 0.002, ctr.z); shadow.scale.setScalar(Math.max(size.x, size.z) * 1.25);
      const r = Math.max(size.x, size.y * 1.05, size.z) * 0.56, d = r / Math.tan((cam.fov * Math.PI) / 360);
      cam.position.set(ctr.x + d * 0.18, ctr.y + d * 0.42, ctr.z + d * 0.89); cam.lookAt(ctr); cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      const u = canvas.toDataURL("image/png");
      scene.remove(m);
      if (m.userData.own) m.userData.own.forEach((d) => d.dispose());
      return u;
    },
    dispose() { shadow.geometry.dispose(); shadow.material.dispose(); shTex.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch {} },
  };
}
