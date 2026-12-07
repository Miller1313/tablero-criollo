// ============================================================================
// Íconos 3D: cada ficha y cada booster se renderiza UNA vez como modelo 3D real
// (luz, sombra, volumen) en un lienzo pequeño fuera de pantalla y se guarda como
// imagen. Así el arsenal, la mochila y los menús muestran el modelo 3D sin tener
// una escena WebGL viva por cada botón. Si el teléfono no tiene WebGL, se quedan
// los dibujos originales (emoji / SVG) como respaldo.
// ============================================================================
const cache = new Map();
let state = 0; // 0 sin empezar · 1 trabajando · 2 listo · 3 sin WebGL
const listeners = new Set();
export const icon3d = (key) => cache.get(key);
export const icons3dReady = () => state === 2;
export function onIcons3d(f) { listeners.add(f); return () => listeners.delete(f); }

export function startIcons3d() {
  if (state) return;
  state = 1;
  const go = () => build().catch(() => { state = 3; });
  (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(go, { timeout: 1500 });
}

async function build() {
  const THREE = await import("three");
  const { makeModel, ALL_PIECES } = await import("./models3d.js");
  const { BOOSTER_KEYS } = await import("../data/board.js");
  const S = 160;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = S;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: "low-power" }); }
  catch { state = 3; return; }
  renderer.useLegacyLights = true; renderer.setPixelRatio(1); renderer.setSize(S, S, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#fff6e0", "#5a4a3a", 0.75));
  const key = new THREE.DirectionalLight("#ffffff", 1.35); key.position.set(2.5, 4, 3.5); scene.add(key);
  const rim = new THREE.DirectionalLight("#bfe0ff", 0.7); rim.position.set(-3, 2, -2.5); scene.add(rim);
  // sombra de contacto (disco suave bajo el modelo)
  const sh = document.createElement("canvas"); sh.width = sh.height = 64; const g = sh.getContext("2d"); const rg = g.createRadialGradient(32, 32, 2, 32, 32, 31); rg.addColorStop(0, "rgba(0,0,0,.55)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const shTex = new THREE.CanvasTexture(sh);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const box = new THREE.Box3(), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  const jobs = [...BOOSTER_KEYS.map((k) => "b:" + k), ...ALL_PIECES];
  for (let i = 0; i < jobs.length; i++) {
    const k = jobs[i];
    try {
      const m = makeModel(k);
      if (k === "b:bachaquero") { m.rotation.y = -1.05; if (m.userData.loot) m.remove(m.userData.loot); } else if (k.startsWith("b:")) m.rotation.y = -0.45; else m.rotation.y = -0.5;
      scene.add(m);
      box.setFromObject(m); box.getSize(size); box.getCenter(ctr);
      shadow.position.set(ctr.x, box.min.y + 0.002, ctr.z); shadow.scale.setScalar(Math.max(size.x, size.z) * 1.25);
      const r = Math.max(size.x, size.y * 1.05, size.z) * 0.56, d = r / Math.tan((cam.fov * Math.PI) / 360) * 1.0;
      cam.position.set(ctr.x + d * 0.18, ctr.y + d * 0.42, ctr.z + d * 0.89); cam.lookAt(ctr); cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      cache.set(k, canvas.toDataURL("image/png"));
      scene.remove(m);
    } catch {}
    if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0)); // no trabar la interfaz
  }
  shadow.geometry.dispose(); shadow.material.dispose(); shTex.dispose();
  renderer.dispose(); try { renderer.forceContextLoss(); } catch {}
  state = 2;
  // cambia en pantalla los íconos que ya estaban dibujados
  document.querySelectorAll("[data-i3]").forEach((el) => { const u = cache.get(el.dataset.i3); if (u) el.innerHTML = `<img src="${u}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">`; });
  listeners.forEach((f) => { try { f(); } catch {} });
}
