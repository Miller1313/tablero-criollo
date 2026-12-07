// ============================================================================
// Dados especiales 3D (Dado Dorado y Dado Eléctrico): modelo WebGL con aristas
// redondeadas, puntos hundidos, material propio y reflejos. SOLO es apariencia:
// la cara final es exactamente el valor que ya decidió el motor del juego.
// Un único renderizador pequeño se reutiliza en todos los lanzamientos y se libera
// al salir de la partida (disposeDice3D).
// ============================================================================
let R = null, loading = null;

async function get() {
  if (R) return R;
  if (loading) return loading;
  loading = (async () => {
    const THREE = await import("three");
    const { envTex } = await import("../render/models3d.js");
    const canvas = document.createElement("canvas"); canvas.className = "dice3d-cv";
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }); } catch { return null; }
    renderer.useLegacyLights = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight("#fff6e0", "#3a3028", 0.7));
    const kl = new THREE.DirectionalLight("#ffffff", 1.5); kl.position.set(2, 4, 4); scene.add(kl);
    const rl = new THREE.DirectionalLight("#a8d8ff", 0.7); rl.position.set(-3, 1, -2); scene.add(rl);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 30); cam.position.set(0, 0.5, 3.2); cam.lookAt(0, 0.05, 0);
    const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
    // cubo de aristas redondeadas: caja subdividida cuyos vértices se empujan hacia una esquina esférica
    const body = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);
    { const p = body.attributes.position, r = 0.16, v = new THREE.Vector3(), c = new THREE.Vector3(), lim = 0.5 - r;
      const nr = body.attributes.normal;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-lim, Math.min(lim, v.x)), Math.max(-lim, Math.min(lim, v.y)), Math.max(-lim, Math.min(lim, v.z))); v.sub(c); if (v.lengthSq() > 1e-9) { v.normalize(); nr.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r); } v.add(c); p.setXYZ(i, v.x, v.y, v.z); } }
    const env = envTex();
    // marcas "eléctricas" grabadas en el dado oscuro (textura pequeña generada)
    const ev = document.createElement("canvas"); ev.width = ev.height = 128; const g = ev.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#5ff0ff"; g.lineWidth = 2.2;
    for (let i = 0; i < 7; i++) { g.beginPath(); let x = Math.random() * 128, y = Math.random() * 128; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    const veins = new THREE.CanvasTexture(ev);
    const MAT = {
      dorado: { body: new THREE.MeshStandardMaterial({ color: lin("#f4c242"), metalness: 1, roughness: 0.2, envMap: env, envMapIntensity: 1.4 }), pip: new THREE.MeshStandardMaterial({ color: lin("#4a2c00"), metalness: 0.6, roughness: 0.45 }) },
      electrico: { body: new THREE.MeshStandardMaterial({ color: lin("#141a26"), metalness: 0.7, roughness: 0.32, envMap: env, envMapIntensity: 0.9, emissive: lin("#2fd8ff"), emissiveMap: veins, emissiveIntensity: 0.9 }), pip: new THREE.MeshBasicMaterial({ color: lin("#7cf6ff"), toneMapped: false }) },
    };
    // puntos: medias esferas hundidas en cada cara (1 frente, 6 atrás, 2 derecha, 5 izquierda, 3 arriba, 4 abajo)
    const pipG = new THREE.SphereGeometry(0.085, 12, 8);
    const L = 0.27, FACE = { 1: [[0, 0]], 2: [[-L, L], [L, -L]], 3: [[-L, L], [0, 0], [L, -L]], 4: [[-L, L], [L, L], [-L, -L], [L, -L]], 5: [[-L, L], [L, L], [0, 0], [-L, -L], [L, -L]], 6: [[-L, L], [L, L], [-L, 0], [L, 0], [-L, -L], [L, -L]] };
    const place = { 1: (a, b) => [a, b, 0.5], 6: (a, b) => [-a, b, -0.5], 2: (a, b) => [0.5, b, -a], 5: (a, b) => [-0.5, b, a], 3: (a, b) => [a, 0.5, -b], 4: (a, b) => [a, -0.5, b] };
    const pips = []; for (const n in FACE) for (const [a, b] of FACE[n]) pips.push(place[n](a, b));
    const dice = {};
    for (const k in MAT) {
      const grp = new THREE.Group(); grp.add(new THREE.Mesh(body, MAT[k].body));
      const im = new THREE.InstancedMesh(pipG, MAT[k].pip, pips.length); const m4 = new THREE.Matrix4();
      pips.forEach((p, i) => { m4.makeScale(1, 1, 1).setPosition(p[0] * 0.985, p[1] * 0.985, p[2] * 0.985); im.setMatrixAt(i, m4); });
      grp.add(im); grp.visible = false; scene.add(grp); dice[k] = grp;
    }
    // descargas eléctricas alrededor del dado
    const bN = 18, bp = new Float32Array(bN * 6), bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(bp, 3));
    const bolts = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: lin("#aef8ff"), toneMapped: false, transparent: true })); bolts.visible = false; scene.add(bolts);
    const flashM = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const flashS = new THREE.Mesh(new THREE.CircleGeometry(1, 32), flashM); flashS.position.z = -0.2; scene.add(flashS);
    R = {
      THREE, renderer, scene, cam, canvas, dice, bolts, bp, bg, flashS, flashM,
      dispose() { renderer.dispose(); try { renderer.forceContextLoss(); } catch {} body.dispose(); pipG.dispose(); bg.dispose(); veins.dispose(); flashS.geometry.dispose(); flashM.dispose(); Object.values(MAT).forEach((m) => { m.body.dispose(); m.pip.dispose(); }); },
    };
    return R;
  })();
  const r = await loading; loading = null; return r;
}
// orientación final para que la cara "v" mire a la cámara
const FINAL = { 1: [0, 0], 6: [0, Math.PI], 2: [0, -Math.PI / 2], 5: [0, Math.PI / 2], 3: [Math.PI / 2, 0], 4: [-Math.PI / 2, 0] };

// mueve el dado especial dentro de "host" durante "dur" ms; onTrail(x,y) emite la estela en pantalla
export async function rollSpecial(host, value, skin, dur, { onTrail, onLand } = {}) {
  const r = await get();
  if (!r) return false;
  const { renderer, scene, cam, canvas, dice, bolts, bp, bg, flashS, flashM } = r;
  const size = Math.round((host.clientWidth || 160) * 1.6);
  renderer.setSize(size, size, false); canvas.style.width = canvas.style.height = size + "px";
  host.appendChild(canvas);
  Object.entries(dice).forEach(([k, d]) => { d.visible = k === skin; });
  const d = dice[skin]; if (!d) return false;
  const [fx, fy] = FINAL[value] || [0, 0];
  const sx = Math.PI * 2 * (3 + Math.floor(Math.random() * 2)), sy = Math.PI * 2 * (2 + Math.floor(Math.random() * 2)), sz = Math.PI * 2 * (Math.random() > 0.5 ? 1 : -1);
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const t0 = performance.now(); let landed = false, lastTrail = 0;
  return new Promise((res) => {
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = ease(k);
      d.rotation.set(fx + sx * (1 - e), fy + sy * (1 - e), sz * (1 - e), "XYZ");
      const bounce = k < 0.86 ? Math.abs(Math.sin(k * Math.PI * 3.5)) * 0.25 * (1 - k) : 0; d.position.y = bounce;
      if (skin === "electrico" && (k < 1 || now - t0 < dur + 260)) {
        const on = k < 1 ? Math.random() > 0.45 : true; bolts.visible = on;
        if (on) { for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI, rr = 0.78; const x = Math.sin(b) * Math.cos(a) * rr, y = Math.cos(b) * rr + d.position.y, z = Math.sin(b) * Math.sin(a) * rr; bp.set([x, y, z, x + (Math.random() - 0.5) * 0.35, y + (Math.random() - 0.5) * 0.35, z + (Math.random() - 0.5) * 0.35], i * 6); } bg.attributes.position.needsUpdate = true; }
      } else bolts.visible = false;
      if (now - lastTrail > 45 && k < 0.85) { lastTrail = now; const rc = host.getBoundingClientRect(); onTrail && onTrail(rc.left + rc.width / 2, rc.top + rc.height / 2); }
      if (k >= 1 && !landed) { landed = true; onLand && onLand(); }
      const fk = landed ? Math.max(0, 1 - (now - t0 - dur) / 380) : 0;           // destello al detenerse
      flashM.opacity = fk * 0.85; flashM.color.set(skin === "dorado" ? "#fff2b0" : "#9ff6ff"); flashS.scale.setScalar(0.6 + (1 - fk) * 0.9);
      renderer.render(scene, cam);
      if (now - t0 < dur + 420) requestAnimationFrame(frame); else res(true);
    };
    requestAnimationFrame(frame);
  });
}
export function disposeDice3D() { if (R) { R.dispose(); R.canvas.remove(); R = null; } }
