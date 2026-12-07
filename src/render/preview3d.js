// ============================================================================
// Vista previa 3D interactiva para la pantalla PERSONALIZAR: un solo renderizador
// pequeño, el modelo sobre una peana, se gira arrastrando con el dedo (o solo),
// y demostraciones de estelas y emotes. Se detiene y libera al salir de la pantalla.
// ============================================================================
export async function createPreview(host) {
  const THREE = await import("three");
  const { makeModel, customPawn, pawnKey } = await import("./models3d.js");
  const { createParticles } = await import("./particles3d.js");
  const canvas = document.createElement("canvas"); canvas.className = "pv3d";
  host.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }); }
  catch { canvas.remove(); return null; }
  renderer.useLegacyLights = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#fff6e0", "#4a3a2a", 0.75));
  const kl = new THREE.DirectionalLight("#ffffff", 1.3); kl.position.set(2.5, 4, 3); scene.add(kl);
  const rl = new THREE.DirectionalLight("#9fd0ff", 0.6); rl.position.set(-3, 2, -3); scene.add(rl);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  const disposables = [], anims = [];
  // peana circular con borde dorado
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.16, 48), new THREE.MeshStandardMaterial({ color: lin("#1e3a2a"), roughness: 0.6 }));
  base.position.y = -0.08; scene.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 8, 64), new THREE.MeshStandardMaterial({ color: lin("#e2c37a"), metalness: 0.8, roughness: 0.3 }));
  rim.rotation.x = Math.PI / 2; scene.add(rim);
  disposables.push(base.geometry, base.material, rim.geometry, rim.material);
  const PF = createParticles(THREE, scene, anims, disposables, () => 1);
  const holder = new THREE.Group(); scene.add(holder);
  let obj = null, own = null, rotY = -0.4, vel = 0.5, dragging = false, lastX = 0, demo = null;
  const box = new THREE.Box3(), size = new THREE.Vector3();
  function fit(o) {
    box.setFromObject(o); box.getSize(size);
    const s = 1.5 / Math.max(size.y, size.x * 0.9, size.z * 0.9, 0.01);
    o.scale.multiplyScalar(s); box.setFromObject(o); o.position.y -= box.min.y;
  }
  const api = {
    show(keyOrPawn) {
      if (obj) { holder.remove(obj); if (own) own.forEach((d) => d.dispose()); }
      const pw = typeof keyOrPawn === "object" ? keyOrPawn : null;
      obj = pw && pw.id === "custom" && pw.img ? customPawn(pw.img) : makeModel(pw ? pawnKey(pw) : keyOrPawn);
      own = obj.userData.own || null;
      holder.add(obj); fit(obj); holder.position.set(0, 0, 0);
    },
    // demostración de la estela: la pieza da una vuelta sobre la peana dejando su rastro
    demoTrail(kind) { demo = { type: "trail", kind, t0: performance.now() }; },
    demoReact(type) { demo = { type: "react", kind: type, t0: performance.now() }; const top = (obj ? box.setFromObject(obj).max.y : 1.2); if (type === "dolor") PF.stars(holder.position.x, top, holder.position.z, 0.9); if (type === "enfado") PF.anger(holder.position.x, top, holder.position.z, 0.9); },
    dispose() { alive = false; ro.disconnect(); renderer.dispose(); try { renderer.forceContextLoss(); } catch {} disposables.forEach((d) => d.dispose && d.dispose()); if (own) own.forEach((d) => d.dispose()); canvas.remove(); },
  };
  // girar con el dedo
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; rotY += dx * 0.012; vel = dx * 0.6; });
  const up = () => { dragging = false; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  const ro = new ResizeObserver(() => { const w = host.clientWidth || 200, h = host.clientHeight || 200; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); });
  ro.observe(host);
  cam.position.set(0, 1.55, 3.9); cam.lookAt(0, 0.7, 0);
  let alive = true, t0 = performance.now(), last = t0;
  const loop = (now) => {
    if (!alive) return;
    if (!host.isConnected) { api.dispose(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dragging) { vel *= 0.94; rotY += (0.45 + vel) * dt; }
    holder.rotation.set(0, rotY, 0); holder.position.set(0, 0, 0); holder.scale.set(1, 1, 1);
    if (demo) {
      const k = (now - demo.t0) / 1000;
      if (demo.type === "trail") {
        if (k > 2.6) demo = null;
        else { const a = k * 2.6, x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.35, y = Math.abs(Math.sin(k * 9)) * 0.18; holder.position.set(x, y, z); if (Math.random() < 0.9) PF.trail(demo.kind, x, y + 0.08, z, 0.9); }
      } else if (demo.type === "react") {
        if (k > 1.1) demo = null;
        else if (demo.kind === "dolor") { holder.rotation.x = -Math.sin(Math.min(1, k / 0.25) * Math.PI) * 0.5 * (1 - k); holder.scale.y = 1 - 0.18 * Math.sin(Math.min(1, k * 3) * Math.PI); }
        else { holder.rotation.z = Math.sin(k * 40) * 0.1 * (1 - k); holder.scale.y = 1 + Math.sin(k * 26) * 0.06 * (1 - k); }
      }
    }
    anims.forEach((f) => f((now - t0) / 1000));
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return api;
}
