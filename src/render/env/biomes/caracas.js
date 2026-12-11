// ============================================================================
// CARACAS · Distrito Capital — maqueta realista (solo el tablero, sin mesa).
// Materiales PBR (MeshStandardMaterial) con reflejo de ambiente, texturas detalladas
// generadas en el teléfono (asfalto, aceras, fachadas, techos, grama), colores naturales,
// casillas mate y escaleras de madera. Ávila con bosque denso, teleférico y Hotel Humboldt,
// autopistas con carros, Esfera de Soto, fuente de Plaza Venezuela, Plaza Bolívar y la
// Catedral, UCV, Parque del Este con el barco, El Hatillo, edificios y rótulos.
// Cada pieza importante tiene una "ranura": si se agrega un .glb en
// public/models/caracas/ (ver LEEME.md), el juego lo usa en lugar del modelo hecho por código.
// ============================================================================
import { slot } from "../models.js";
// Todo el tablero se dibuja en código. De archivos solo se usan la imagen del fondo (el Ávila con el hotel)
// y los árboles/palmeras de public/models/caracas (ranuras "arbol" y "palmera").
const own = (k, name, list, fallback) => { if (fallback) fallback(); };

export default function caracas(k) {
  const { THREE, hash, fbm, C } = k;
  const HI = k.Q.terrain >= 150;                                     // calidad media/alta: más detalle
  k.lights({ sky: "#d4e2f4", ground: "#3a4250", hemi: 0.6, sun: "#fff1dc", sunI: 2.1, dir: [-11, 20, 12] });   // luz con tono azulado que armoniza con el piso
  k.fog("#4a5666", 60, 135);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, ZB = -17;
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // materiales PBR compartidos
  const MC = new Map();
  // Materiales Lambert (iluminación sencilla, mucho más rápida en el teléfono). Solo lo muy pulido
  // (agua) sigue con material PBR. Las opciones de PBR se ignoran en Lambert.
  const S = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) { const { roughness = 0.85, metalness = 0, envMapIntensity, ...rest } = o; MC.set(key, roughness < 0.12 ? new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest }) : new THREE.MeshLambertMaterial({ color, ...rest })); } return MC.get(key); };
  const ridge = (x, z) => { const n = 1 - Math.abs(fbm(x * 0.09, z * 0.11) * 2 - 1); return n * n; };
  // ---------------- el Ávila
  const avila = (x, z) => { const t = Math.max(0, Math.min(1, (Z0 - z) / (Z0 - ZB))); const rise = sm(0, 0.55, t); return Math.max(0, (3.6 + ridge(x + 7, z) * 3.2 + fbm(x * 0.35, z * 0.35) * 0.7 - Math.pow(x / 15, 2) * 2.0) * rise * (1 - 0.15 * sm(0.78, 1, t))); };
  let MT = false;                                                    // ¿hay Ávila en 3D? (solo si falla la imagen de fondo)
  const hfn = (x, z) => { if (x < X0 || x > X1 || z > Z1 || z < ZB) return -0.75; if (z >= Z0) return -0.02; if (!MT) return -0.75; return avila(x, z) - 0.02; };
  const inBoard = (x, z) => x > X0 + 0.12 && x < X1 - 0.12 && z > Z0 + 0.12 && z < Z1 - 0.12;
  const free = (x, z, d = 0.5) => inBoard(x, z) && k.distPath(x, z) > d && k.notReserved2([x, z]);

  // ---------------- calles
  const RX = 0.25, RZ = -0.1, RR = 1.25;
  const circle = (n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [RX + Math.cos(a) * RR, RZ + Math.sin(a) * RR]; });
  const ROADS = [
    { w: 0.9, hw: true, pts: [[1.65, Z0], [1.6, -6], [1.45, -2.6], [RX + 0.9, RZ - RR + 0.2]] },
    { w: 0.9, hw: true, pts: [[RX + 0.7, RZ + RR - 0.1], [1.55, 2.4], [1.75, 5], [1.75, Z1]] },
    { w: 0.8, hw: true, pts: [[RX - RR + 0.1, RZ + 0.3], [-2.4, 1.0], [-4.2, 2.2], [-5.0, 3.5], [-5.5, 4.6], [-5.5, 7.6], [-5.5, 9.1]] },
    { w: 0.62, hw: true, loop: true, pts: circle() },
    { w: 0.52, pts: [[X0, 9.1], [X1, 9.1]] },
    { w: 0.46, pts: [[X0, -9.52], [X1, -9.52]] },
  ];
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const onRoad = (x, z, pad = 0.15) => ROADS.some((r) => { for (let i = 0; i < r.pts.length - 1; i++) if (segD(x, z, r.pts[i], r.pts[i + 1]) < r.w / 2 + pad) return true; return false; });
  const SP = {
    esfera: [RX, RZ], fuente: [-6.6, 2.0], bolivar: [-9.2, 6.05], catedral: [-11.75, 6.1], ucv: [8.0, -5.7], reloj: [8.75, -5.15],
    parque: [8.5, 1.0], obelisco: [-6.9, -8.98], letrero: [-5.4, -10.75], colonial: [-8.85, 2.3],
  };
  // registra lo que crea una función del kit para poder quitarlo si llega el .glb
  const SCN = k.add(new THREE.Group()).parent;
  const track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };
  const nearSP = (x, z, d) => Object.values(SP).some(([a, b]) => Math.hypot(a - x, b - z) < d);

  // ---------------- reflejo del cielo para los materiales (no en calidad baja)
  let env = null;
  if (k.Q.fx >= 1) {                                                  // solo en calidad alta (en media/baja cuesta mucho)
    env = new THREE.Scene();
    const sg = new THREE.SphereGeometry(50, 32, 16), cols = [], c = new THREE.Color(), p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; if (y > 0) c.set("#8ab8e8").lerp(new THREE.Color("#f2f6fa"), Math.pow(1 - y, 3)); else c.set("#8a8a7a").lerp(new THREE.Color("#c9c4b4"), Math.pow(1 + y, 4)); cols.push(c.r, c.g, c.b); }
    sg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    env.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" })); sun.position.set(-22, 32, 18); env.add(sun);
  }

  // ---------------- suelo: textura realista (asfalto, aceras, grama, manzanas)
  const TW = HI ? 2048 : 1024, TH = Math.round(TW * (Z1 - Z0) / (X1 - X0)), K = TW / 1024;
  const px = (x) => ((x - X0) / (X1 - X0)) * TW, pz = (z) => ((z - Z0) / (Z1 - Z0)) * TH, pw = (w) => (w / (X1 - X0)) * TW;
  const speck = (g, x, y, w, h, n, cols, a = 0.25) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * Math.random(); g.fillRect(x + Math.random() * w, y + Math.random() * h, 1 + Math.random() * 2 * K, 1 + Math.random() * 2 * K); } g.globalAlpha = 1; };
  const groundTex = k.tex(TW, TH, (g, w, h) => {
    // PISO: gris pizarra (un poco azulado), con manzanas y zonas verdes oscurecidas (no compiten con las casillas)
    g.fillStyle = "#3f4753"; g.fillRect(0, 0, w, h);
    const B = 46 * K;
    for (let gx = 0; gx < w; gx += B) for (let gz = 0; gz < h; gz += B) {
      const r = hash(gx, gz), x = gx + 4 * K, z = gz + 4 * K, s = B - 8 * K;
      if (r > 0.64) { g.fillStyle = r > 0.82 ? "#37594a" : "#2f4d3c"; g.fillRect(x, z, s, s); speck(g, x, z, s, s, 50 * K, ["#1f3a2c", "#355a44"], 0.5); }
      else { g.fillStyle = r > 0.32 ? "#383f4a" : "#46505c"; g.fillRect(x, z, s, s); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(x + s * 0.15, z + s * 0.15, s * 0.3, s * 0.25); }
    }
    speck(g, 0, 0, w, h, 7000 * K, ["#77818f", "#22272f"], 0.16);
    const blob = (x, z, rx, rz, c, tex = true) => { g.fillStyle = c; g.beginPath(); g.ellipse(px(x), pz(z), pw(rx), pw(rz), 0, 0, Math.PI * 2); g.fill(); if (tex) speck(g, px(x - rx), pz(z - rz), pw(rx * 2), pw(rz * 2), 400 * K, ["#1f3a2c", "#355a44"], 0.4); };
    blob(RX, RZ, 2.05, 1.95, "#37594a"); blob(SP.fuente[0], SP.fuente[1], 0.95, 0.88, "#555f6d", false);
    blob(SP.ucv[0], SP.ucv[1], 1.25, 1.05, "#37594a"); blob(SP.parque[0], SP.parque[1], 1.65, 1.6, "#2f4d3c");
    g.fillStyle = "#59626f"; g.fillRect(px(SP.bolivar[0] - 1.2), pz(SP.bolivar[1] - 1.05), pw(2.4), pw(2.1));                    // Plaza Bolívar: piso de la plaza
    g.strokeStyle = "#6a7380"; g.lineWidth = pw(0.12); g.beginPath(); g.moveTo(px(SP.bolivar[0] - 1.2), pz(SP.bolivar[1] - 1.05)); g.lineTo(px(SP.bolivar[0] + 1.2), pz(SP.bolivar[1] + 1.05)); g.moveTo(px(SP.bolivar[0] + 1.2), pz(SP.bolivar[1] - 1.05)); g.lineTo(px(SP.bolivar[0] - 1.2), pz(SP.bolivar[1] + 1.05)); g.stroke();
    for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = "#37594a"; g.fillRect(px(SP.bolivar[0] + qx * 0.62 - 0.38), pz(SP.bolivar[1] + qz * 0.55 - 0.3), pw(0.76), pw(0.6)); }
    g.fillStyle = "#525a66"; g.fillRect(px(SP.colonial[0] - 1.1), pz(SP.colonial[1] - 1.05), pw(2.2), pw(2.1));                // complejo colonial
    const path = (r) => { g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)))); if (r.loop) g.closePath(); };
    g.lineCap = "round"; g.lineJoin = "round";
    for (const r of ROADS) { path(r); g.strokeStyle = "#636c78"; g.lineWidth = pw(r.w + 0.22); g.stroke(); }     // acera
    for (const r of ROADS) { path(r); g.strokeStyle = "#4a525e"; g.lineWidth = pw(r.w + 0.06); g.stroke(); }     // bordillo
    for (const r of ROADS) { path(r); g.strokeStyle = "#2b3039"; g.lineWidth = pw(r.w); g.stroke(); }            // asfalto gris carbón
    g.save(); for (const r of ROADS) { path(r); g.lineWidth = pw(r.w); g.strokeStyle = "rgba(255,255,255,.04)"; g.setLineDash([2 * K, 3 * K]); g.stroke(); } g.restore(); g.setLineDash([]);
    for (const r of ROADS) {
      path(r); g.setLineDash([pw(0.2), pw(0.16)]); g.strokeStyle = "rgba(240,240,236,.9)"; g.lineWidth = Math.max(1.5, pw(0.03)); g.stroke(); g.setLineDash([]);
      if (r.hw && !r.loop) { for (const off of [-1, 1]) { g.save(); g.translate(off * pw(r.w * 0.42), 0); path(r); g.strokeStyle = "rgba(240,240,236,.85)"; g.lineWidth = Math.max(1, pw(0.018)); g.stroke(); g.restore(); } }
    }
    // AVENIDAS ENTRE LAS CASILLAS y fondo más oscuro: alrededor de todo el recorrido corre una avenida de asfalto
    // con raya discontinua, bordillo claro y una sombra oscura pegada a cada casilla, para que las casillas resalten.
    // El resto del suelo se oscurece un poco.
    const img = g.getImageData(0, 0, w, h), D = img.data;
    for (let j = 0; j < h; j++) {
      const z = Z0 + ((j + 0.5) / h) * (Z1 - Z0);
      for (let i = 0; i < w; i++) {
        const x = X0 + ((i + 0.5) / w) * (X1 - X0), d = k.distPath(x, z), o = (j * w + i) * 4;
        let r = D[o], gg = D[o + 1], b = D[o + 2];
        if (d < 0.07) { r = 16; gg = 19; b = 24; }                                    // sombra/contorno de la casilla
        else if (d < 0.27) {                                                            // asfalto #232830
          const n = (hash(i * 0.7, j * 0.7) - 0.5) * 8; r = 43 + n; gg = 48 + n; b = 57 + n;
          if (Math.abs(d - 0.17) < 0.011 && ((x * 3.2 + z * 3.2) % 1 + 1) % 1 < 0.55) { r = 226; gg = 222; b = 205; }   // raya
        } else if (d < 0.31) { r = 99; gg = 108; b = 120; }                             // bordillo/acera
        D[o] = r; D[o + 1] = gg; D[o + 2] = b;
      }
    }
    g.putImageData(img, 0, 0);
  }, false);
  groundTex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), S("#ffffff", { map: groundTex, roughness: 0.92 }));
  ground.position.set(0, -0.02, 0); ground.receiveShadow = k.Q.shadows; k.add(ground);

  // ---------------- el Ávila en 3D: solo si NO carga la imagen de fondo (respaldo)
  function avila3D() {
    MT = true;
    {
      const sx = HI ? 160 : 70, sz = Math.round(sx * 0.3);
      const g = new THREE.PlaneGeometry(X1 - X0, Z0 - ZB, sx, sz).rotateX(-Math.PI / 2); g.translate(0, 0, (Z0 + ZB) / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hfn(p.getX(i), Math.min(Z0 - 0.0001, p.getZ(i))));
      g.computeVertexNormals();
      const nr = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color(), A = C("#2f5a26"), B2 = C("#3f6e2e"), L = C("#5a7f3c"), R = C("#7a7465"), D = C("#22421e");
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * 0.8, z * 0.8); c.copy(A).lerp(B2, n); if (n > 0.62) c.lerp(L, 0.5); if (nr.getY(i) < 0.7) c.lerp(D, 0.45); if (nr.getY(i) < 0.5) c.lerp(R, 0.55); if (y < 0.15) c.lerp(C("#7f9a5a"), 0.6); cols.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(g, S("#ffffff", { vertexColors: true, roughness: 0.95 })); m.receiveShadow = k.Q.shadows; k.add(m);
      const spots = [], step = HI ? 0.34 : 0.55;
      for (let x = X0 + 0.3; x < X1 - 0.3; x += step) for (let z = ZB + 0.3; z < Z0 - 0.35; z += step) { const jx = x + (hash(x, z) - 0.5) * step, jz = z + (hash(z, x) - 0.5) * step, y = hfn(jx, jz); if (y > 0.25 && Math.hypot(jx - 1.2, jz + 14.3) > 1.7 && hash(jx * 7, jz * 3) > 0.12) spots.push([jx, y, jz, 0.28 + hash(jx, jz) * 0.25]); }
      const crown = new THREE.IcosahedronGeometry(0.5, 1); crown.scale(1, 0.85, 1);
      k.inst(crown, S("#ffffff", { roughness: 0.95 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + 0.32 * s, z); o.scale.setScalar(s); o.rotation.y = i; const r = hash(i, 9); return r > 0.97 ? "#c97aa0" : r > 0.94 ? "#d9b43a" : ["#2f5a26", "#3a6a2c", "#294f22", "#46773a", "#355f28"][i % 5]; }, { shadow: false });
    }
    const hx = 1.2, hz = -14.3, hy = hfn(hx, hz);
    {
      const winTex = k.tex(256, 128, (g, w, h) => { g.fillStyle = "#efebe4"; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 6; y += 10) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#2e4660"); gr.addColorStop(0.5, "#6f94b4"); gr.addColorStop(1, "#2e4660"); g.fillStyle = gr; g.fillRect(0, y, w, 5); } }, true);
      winTex.repeat.set(3, 1);
      own(k, "hotel", [{ x: hx, y: hy, z: hz, h: 3.2 }], () => {
        const a = k.mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.9, 28), S("#ffffff", { map: winTex, roughness: 0.35, metalness: 0.2 }), { shadow: true }); a.position.set(hx, hy + 1.45, hz);
        const b = k.mesh(new THREE.CylinderGeometry(0.7, 0.66, 0.16, 28), S("#f4f0e8")); b.position.set(hx, hy + 2.98, hz);
        const c = k.mesh(new THREE.BoxGeometry(2.0, 0.5, 1.0), S("#e8e2d6"), { shadow: true }); c.position.set(hx + 0.4, hy + 0.22, hz + 0.5);
        return [a, b, c];
      });
      for (const [dx, dz, h] of [[3.2, -0.6, 2.6], [3.8, 0.3, 1.9], [-2.2, -0.8, 2.2]]) { const ax = hx + dx, az = hz + dz, ay = hfn(ax, az); const ant = k.mesh(new THREE.CylinderGeometry(0.025, 0.06, h, 5), S("#dcdcdc", { metalness: 0.6, roughness: 0.4 })); ant.position.set(ax, ay + h / 2, az); const tip = k.mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: "#ff3a2a" })); tip.position.set(ax, ay + h, az); }
      const s0 = [-9.3, -10.25], s1 = [hx - 1.0, hz + 0.75];
      const a = new THREE.Vector3(s0[0], hfn(...s0) + 0.85, s0[1]), b = new THREE.Vector3(s1[0], hfn(...s1) + 0.75, s1[1]);
      const station = (v, s) => { const st = k.mesh(new THREE.BoxGeometry(0.9 * s, 0.6 * s, 0.7 * s), S("#e9e3d6"), { shadow: true }); st.position.set(v.x, v.y - 0.55, v.z); const rf = k.mesh(new THREE.BoxGeometry(1.0 * s, 0.08, 0.8 * s), S("#9a3e2a")); rf.position.set(v.x, v.y - 0.22, v.z); };
      station(a, 1); station(b, 0.9);
      const lines = [-0.13, 0.13].map((o) => new THREE.LineCurve3(a.clone().add(new THREE.Vector3(0, 0, o)), b.clone().add(new THREE.Vector3(0, 0, o))));
      lines.forEach((c) => k.mesh(new THREE.TubeGeometry(c, 1, 0.012, 4), S("#2a2a2a", { metalness: 0.7, roughness: 0.4 })));
      for (const u of [0.3, 0.58, 0.82]) { const p = lines[0].getPoint(u), gy = hfn(p.x, p.z), hgt = p.y - gy + 0.1; const t = k.mesh(new THREE.CylinderGeometry(0.035, 0.08, hgt, 5), S("#8a8a8a", { metalness: 0.6, roughness: 0.45 })); t.position.set(p.x, gy + hgt / 2, p.z + 0.13); const arm = k.mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), S("#8a8a8a", { metalness: 0.6 })); arm.position.set(p.x, p.y + 0.05, p.z); }
      const N = 10, cabG = k.merge([new THREE.BoxGeometry(0.2, 0.15, 0.16).translate(0, -0.13, 0), new THREE.BoxGeometry(0.02, 0.08, 0.02).translate(0, -0.02, 0)]);
      const cab = k.inst(cabG, S("#ffffff", { roughness: 0.4, metalness: 0.2 }), Array.from({ length: N }, (_, i) => i), (o, i) => { o.position.set(0, -5, 0); return i % 3 === 1 ? "#e0b830" : "#c8302f"; }, { dens: false });
      const o = new THREE.Object3D();
      k.anim((t) => { for (let i = 0; i < N; i++) { const up = i % 2 === 0, L = lines[up ? 0 : 1], u = (t * 0.025 + i / N) % 1, p = L.getPoint(up ? u : 1 - u); o.position.set(p.x, p.y, p.z); o.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); o.updateMatrix(); cab.setMatrixAt(i, o.matrix); } cab.instanceMatrix.needsUpdate = true; });
    }
    {
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 200; const g = cv.getContext("2d");
      const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "#5a3a22"); gr.addColorStop(1, "#38220f"); g.fillStyle = gr; g.fillRect(0, 0, 512, 200);
      for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + hash(i, 1) * 0.12})`; g.beginPath(); g.moveTo(0, hash(i, 2) * 200); g.lineTo(512, hash(i, 3) * 200); g.stroke(); }
      g.strokeStyle = "#d9b86a"; g.lineWidth = 7; g.strokeRect(6, 6, 500, 188);
      g.font = 'bold 92px "Archivo Black",sans-serif'; g.fillStyle = "#f4e2b4"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText("CARACAS", 28, 112);
      g.font = '32px "Poppins",sans-serif'; g.fillStyle = "#e8dcb8"; g.textAlign = "center"; g.fillText("— Distrito Capital —", 220, 168);
      const fx0 = 420, fy0 = 40; [["#ffcc00", 0], ["#0038a8", 1], ["#cf142b", 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(fx0, fy0 + i * 22, 72, 22); }); g.fillStyle = "#ffffff"; for (let i = 0; i < 8; i++) { const a = Math.PI * (0.15 + i * 0.1); g.beginPath(); g.arc(fx0 + 36 + Math.cos(a) * 14, fy0 + 36 - Math.sin(a) * 8, 1.8, 0, Math.PI * 2); g.fill(); }
      const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
      const [sx, sz] = SP.letrero, sy = hfn(sx, sz);
      const board = k.mesh(new THREE.PlaneGeometry(3.2, 1.25), S("#ffffff", { map: st, roughness: 0.6 })); board.position.set(sx, sy + 1.25, sz); board.rotation.x = -0.12;
      const back = k.mesh(new THREE.BoxGeometry(3.3, 1.35, 0.08), S("#2a1a10"), { shadow: true }); back.position.set(sx, sy + 1.25, sz - 0.05); back.rotation.x = -0.12;
      for (const dx of [-1.2, 1.2]) { const p = k.mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 6), S("#2a1a10")); p.position.set(sx + dx, sy + 0.4, sz - 0.08); }
    }
    k.particles({ count: 40, box: [-12, 12, 5, 8, -16.5, -11], color: "#ffffff", size: 3, drift: [0.35, 0, 0], wobble: 0.5, opacity: 0.12 });
    walls(Z0, ZB, false);
    k.shadowsDirty && k.shadowsDirty();
  }

  // ---------------- costados de la maqueta (madera oscura) y marco
  function walls(zA, zEnd, front) {
    const B = -0.75, pos = [];
    const wall = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ay = hfn(ax, az) + 0.02, by = hfn(bx, bz) + 0.02; pos.push(ax, ay, az, bx, by, bz, ax, B, az, bx, by, bz, bx, B, bz, ax, B, az); } };
    const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * (i / n), a[1] + (b[1] - a[1]) * (i / n)]);
    const e = 0.001;
    if (front) wall(line([X0 + e, Z1 - e], [X1 - e, Z1 - e], 4));
    wall(line([X1 - e, zA - e], [X1 - e, zEnd + e], 48)); wall(line([X1 - e, zEnd + e], [X0 + e, zEnd + e], 48)); wall(line([X0 + e, zEnd + e], [X0 + e, zA - e], 48));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const woodTex = k.tex(256, 64, (c, w, h) => { c.fillStyle = "#4a3222"; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${20 + i % 3 * 10},12,6,${0.25 + hash(i, 1) * 0.3})`; c.lineWidth = 1 + hash(i, 2) * 2; c.beginPath(); c.moveTo(0, hash(i, 3) * h); c.bezierCurveTo(w * 0.3, hash(i, 4) * h, w * 0.6, hash(i, 5) * h, w, hash(i, 6) * h); c.stroke(); } });
    k.add(new THREE.Mesh(g, S("#ffffff", { map: woodTex, side: THREE.DoubleSide, roughness: 0.7 })));
    const rimM = S("#3e2a1c", { roughness: 0.6 });
    const rim = (w, d, x, z) => { const m = k.mesh(new THREE.BoxGeometry(w, 0.1, d), rimM); m.position.set(x, 0.03, z); };
    if (front) { rim(X1 - X0 + 0.16, 0.16, 0, Z1); rim(0.16, Z1 - Z0, X0, 0); rim(0.16, Z1 - Z0, X1, 0); rim(X1 - X0 + 0.16, 0.16, 0, Z0); }
    const bottom = k.mesh(new THREE.PlaneGeometry(X1 - X0, zA - zEnd).rotateX(Math.PI / 2), rimM); bottom.position.set(0, B, (zA + zEnd) / 2);
  }
  walls(Z1, Z0, true);                                               // borde de madera oscura, como la maqueta de referencia

  // ---------------- FONDO: imagen del Ávila (public/fondos/caracas.jpg) parada detrás del tablero.
  // Para cambiarla: reemplaza ese archivo por otra imagen con el mismo nombre (horizontal, ~16:9).
  // Se usa la franja de la montaña (sin la carretera de abajo) y los lados se completan con un reflejo
  // de la misma montaña, para que la cordillera cubra todo el ancho del tablero como en la maqueta.
  // La cámara deja espacio arriba para que se vea la montaña completa (ver FONDO_ALTO / fitPts).
  // Si la imagen no carga, se construye el Ávila en 3D como antes.
  const CROP_T = 0.05, CROP_B = 0.85;                                   // parte de la imagen que se usa (arriba / abajo)
  const FW = 26, FH = 6.5;                                              // tamaño del fondo en el mundo (ancho / alto)
  const FONDO_ALTO = 0.93;                                              // hasta qué altura del fondo debe verse en pantalla
  const TILT = Math.atan2(18, 16.5);                                    // mismo ángulo que la cámara: se ve de frente
  const FB = new THREE.Vector3(0, -0.5, Z0 - 0.3);                      // pie del fondo (detrás del borde trasero)
  const fitPts = [[FB.x, FB.y + Math.cos(TILT) * FH * FONDO_ALTO, FB.z - Math.sin(TILT) * FH * FONDO_ALTO]];
  {
    const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH).translate(0, FH / 2, 0), mat);
    plane.rotation.x = -TILT; plane.position.copy(FB); plane.renderOrder = -10; k.add(plane);
    const img = new Image();
    img.onload = () => {
      const W = 2048, H = Math.round(W * FH / FW), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const g = cv.getContext("2d");
      const sy = img.height * CROP_T, sh = img.height * (CROP_B - CROP_T);
      const dw = Math.min(W, H * img.width / sh), x0 = (W - dw) / 2, side = x0;   // imagen al centro, reflejos a los lados
      g.drawImage(img, 0, sy, img.width, sh, x0, 0, dw, H);
      if (side > 0) {
        // solo se refleja el borde de la montaña (el 22 % de cada lado), estirado: así no se repiten el letrero ni el hotel
        const sw = Math.min(img.width * 0.22, side * img.width / dw);
        g.save(); g.translate(x0, 0); g.scale(-1, 1); g.drawImage(img, 0, sy, sw, sh, 0, 0, side, H); g.restore();
        g.save(); g.translate(x0 + dw, 0); g.scale(-1, 1); g.drawImage(img, img.width - sw, sy, sw, sh, -side, 0, side, H); g.restore();
      }
      g.globalCompositeOperation = "destination-in";                     // bordes que se funden con el cielo
      const fx = g.createLinearGradient(0, 0, W, 0); fx.addColorStop(0, "rgba(0,0,0,0)"); fx.addColorStop(0.07, "#000"); fx.addColorStop(0.93, "#000"); fx.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fx; g.fillRect(0, 0, W, H);
      const fy = g.createLinearGradient(0, 0, 0, H); fy.addColorStop(0, "rgba(0,0,0,0)"); fy.addColorStop(0.12, "#000"); fy.addColorStop(1, "#000");
      g.fillStyle = fy; g.fillRect(0, 0, W, H);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      mat.map = t; mat.opacity = 1; mat.needsUpdate = true;
      k.shadowsDirty && k.shadowsDirty();
    };
    img.onerror = () => { if (plane.parent) plane.parent.remove(plane); fitPts.length = 0; avila3D(); };
    img.src = "fondos/caracas.jpg";
  }

  // ---------------- CIUDAD: edificios, casas coloniales y árboles hechos en código, entre las casillas.
  // Cada edificio se acomoda al espacio libre (no pisa casillas ni calles) y su altura se limita para que
  // nunca tape una casilla que esté detrás (desde la cámara).
  const FL = 0.32;                                                     // alto de un piso
  const speckT = (g, w, h, n, cols, a) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * hash(i, 3); g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 1 + hash(i, 4) * 2, 1 + hash(i, 5) * 2); } g.globalAlpha = 1; };
  const facTex = (kind) => k.tex(128, 128, (g, w, h) => {                 // 4 pisos por textura (32 px por piso)
    if (kind === "res") {                                                // residencial con balcones
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) { for (let x = 5; x < w; x += 25) { g.fillStyle = "#4a5c70"; g.fillRect(x, y + 7, 15, 15); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y + 7, 15, 4); } g.fillStyle = "#d8d3c8"; g.fillRect(0, y + 24, w, 5); g.fillStyle = "#b8b2a6"; g.fillRect(0, y + 29, w, 1); }
    } else if (kind === "ofi") {                                         // oficinas de vidrio
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#4f7290"); gr.addColorStop(0.5, "#a9c6da"); gr.addColorStop(1, "#46627a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#23303c"; g.lineWidth = 2; for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    } else {                                                             // colonial: muro claro, ventanas con reja y zócalo
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); speckT(g, w, h, 400, ["#e8e0d0", "#d8cfbd"], 0.6);
      for (let y = 0; y < h; y += 32) for (let x = 10; x < w; x += 32) { g.fillStyle = "#3b2c22"; g.fillRect(x, y + 8, 12, 16); g.beginPath(); g.arc(x + 6, y + 8, 6, Math.PI, 0); g.fill(); g.fillStyle = "#f4efe6"; g.fillRect(x - 2, y + 24, 16, 2); }
      g.fillStyle = "rgba(0,0,0,.12)"; for (let y = 28; y < h; y += 32) g.fillRect(0, y, w, 4);
    }
  });
  const FAC = { res: facTex("res"), ofi: facTex("ofi"), col: facTex("col") };
  const roofTex = k.tex(64, 64, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); speckT(g, w, h, 160, ["#9a968c", "#c8c4ba"], 0.6); g.fillStyle = "#b9b5ab"; g.fillRect(8, 8, 14, 10); g.fillStyle = "#8a8a8a"; g.fillRect(40, 36, 10, 14); }, false);
  const tileTex = k.tex(64, 64, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,30,15,.35)"; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) g.fillRect(x, y, 1, 8); });
  const MAT = {
    res: [S("#ffffff", { map: FAC.res, roughness: 0.8 }), S("#ffffff", { map: roofTex, roughness: 0.9 })],
    ofi: [S("#ffffff", { map: FAC.ofi, roughness: 0.18, metalness: 0.35 }), S("#ffffff", { map: roofTex, roughness: 0.9 })],
    col: [S("#ffffff", { map: FAC.col, roughness: 0.9 }), S("#ffffff", { map: roofTex, roughness: 0.9 })],
  };
  const tileM = S("#ffffff", { map: tileTex, roughness: 0.85, flatShading: true });
  const bGeo = new Map();
  const blockGeo = (nf) => {                                            // caja de nf pisos; la fachada se repite por piso (no se estira)
    if (bGeo.has(nf)) return bGeo.get(nf);
    const h = nf * FL, g = new THREE.BoxGeometry(1, h, 1).translate(0, h / 2, 0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * nf / 4);
    bGeo.set(nf, g); return g;
  };
  const gable = (() => { const rr = 0.62, g = new THREE.CylinderGeometry(rr, rr, 1.08, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 0.5, 1); g.translate(0, rr * 0.25, 0); return g; })();
  const KEEP = [                                                        // lugares reservados a los monumentos [x, z, radio x, radio z]
    [RX, RZ, 2.15, 2.05], [SP.fuente[0], SP.fuente[1], 0.85, 0.85], [SP.bolivar[0], SP.bolivar[1], 1.3, 1.15], [SP.catedral[0], SP.catedral[1], 0.75, 0.95],
    [SP.colonial[0], SP.colonial[1], 1.2, 1.15], [SP.ucv[0], SP.ucv[1], 1.4, 1.2], [SP.reloj[0], SP.reloj[1], 0.3, 0.3], [SP.parque[0], SP.parque[1], 1.6, 1.55],
    [SP.obelisco[0], SP.obelisco[1], 0.45, 0.45], [1.75, 6.1, 1.55, 0.45],
  ];
  const kept = (x, z, pad = 0) => KEEP.some(([a, b, rx, rz]) => ((x - a) / (rx + pad)) ** 2 + ((z - b) / (rz + pad)) ** 2 < 1);
  const clearBack = (x, z, half) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 + 0.05) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
  const PAST = ["#f3d27a", "#e9a46a", "#9cc6d8", "#f4ead6", "#e6b5b5", "#b9d48c", "#f0c9a0", "#c9b6e0"];      // casas coloniales de colores
  const CREAM = ["#f2efe8", "#ebe3d3", "#e2e8ec", "#f1e4d2", "#e9e4dc"];
  const colorful = (x, z) => (x > 10.6 && z > 4.2) || (x < -6.8 && z > 3.6) || Math.hypot(x - SP.colonial[0], z - SP.colonial[1]) < 2.2;
  const BL = { res: [], ofi: [], col: [] }, HOUSES = [], TREES = [], used = [];
  // regla de oro: nada tapa las casillas ni las fichas. Todo deja un pasillo libre alrededor de cada casilla
  // y su altura queda muy por debajo de lo que taparía la casilla de atrás (la cámara mira desde adelante).
  const GAP = 0.3, HF = 0.6;                                           // pasillo libre (en unidades) y fracción de altura permitida
  const addTree = (x, z, sc) => { if (k.distPath(x, z) < GAP) return; const cb = clearBack(x, z, 0.2); const s2 = Math.min(sc, cb * HF - 0.05); if (s2 >= 0.24) TREES.push([x, -0.02, z, s2]); };
  const blocked = (x, z, r) => used.some(([a, b, q]) => Math.abs(a - x) < (q + r) && Math.abs(b - z) < (q + r));
  const spots = k.freeSpots(0.16, [X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3], 0.56).filter(([x, z]) => !kept(x, z) && k.notReserved2([x, z]));
  for (const [x, z] of spots) {
    const d = k.distPath(x, z);
    let s = Math.min(0.75, 2 * (d - GAP + 0.08));
    while (s >= 0.3 && onRoad(x, z, s * 0.5)) s -= 0.08;
    if (s < 0.3 || blocked(x, z, s / 2)) { if (d > 0.16 && !onRoad(x, z, 0.12) && !blocked(x, z, 0.15) && hash(x * 7, z * 3) > 0.35) addTree(x, z, Math.min(0.7, 0.35 + d * 0.5)); continue; }
    const edgeBack = z < -8.5, edgeSide = Math.abs(x) > 11.0, front = z > 8.5;
    if (!edgeBack && !edgeSide && !front && hash(x * 2.7, z * 4.3) < 0.3) { addTree(x, z, Math.min(0.55, 0.3 + d * 0.4)); continue; }   // menos edificios en el centro
    const hlim = edgeBack || (edgeSide && z < 4.2 && !colorful(x, z)) ? 9 : clearBack(x, z, s / 2) * HF - 0.08;
    const ry = (hash(x, z) > 0.5 ? 0 : Math.PI / 2) + (hash(z, x) - 0.5) * 0.08;
    const r = hash(x * 1.3, z * 2.1);
    if (!front && !colorful(x, z) && hlim >= 3 * FL && s >= 0.5 && r > 0.25) {          // edificio de varios pisos
      const cap = edgeBack || edgeSide ? 4 + Math.floor(hash(x, z * 5) * 5) : 3;
      const nf = Math.max(3, Math.min(cap, Math.floor(hlim / FL)));
      const kind = r > 0.82 ? "ofi" : "res";
      BL[kind].push({ x, z, s, nf, ry, c: kind === "ofi" ? "#ffffff" : CREAM[Math.floor(hash(z, x * 3) * CREAM.length)] });
      used.push([x, z, s / 2]);
    } else if (hlim >= 0.5 || (front && d > 0.3)) {                     // casa colonial con techo de tejas
      const nf = 1;
      HOUSES.push({ x, z, s: Math.min(s, front ? 0.42 : 0.62), nf, ry, c: colorful(x, z) || r > 0.55 ? PAST[Math.floor(hash(x * 5, z) * PAST.length)] : CREAM[Math.floor(hash(x, z * 7) * CREAM.length)] });
      used.push([x, z, s / 2]);
    } else if (!onRoad(x, z, 0.12)) addTree(x, z, Math.min(0.7, 0.35 + d * 0.5));
  }
  // instancias: bloques por tipo y número de pisos (la fachada lleva el color de cada edificio)
  for (const kind of ["res", "ofi"]) {
    const groups = new Map(); BL[kind].forEach((b) => { if (!groups.has(b.nf)) groups.set(b.nf, []); groups.get(b.nf).push(b); });
    for (const [nf, L] of groups) { const [fm, rm] = MAT[kind]; k.inst(blockGeo(nf), [fm, fm, rm, rm, fm, fm], L, (o, b) => { o.position.set(b.x, -0.02, b.z); o.scale.set(b.s, 1, b.s * 0.9); o.rotation.y = b.ry; return b.c; }, { shadow: true, dens: false }); }
  }
  {
    const groups = new Map(); HOUSES.forEach((b) => { if (!groups.has(b.nf)) groups.set(b.nf, []); groups.get(b.nf).push(b); });
    const [fm, rm] = MAT.col;
    for (const [nf, L] of groups) {
      k.inst(blockGeo(nf), [fm, fm, rm, rm, fm, fm], L, (o, b) => { o.position.set(b.x, -0.02, b.z); o.scale.set(b.s, 1, b.s * 0.82); o.rotation.y = b.ry; return b.c; }, { shadow: true, dens: false });
      k.inst(gable, tileM, L, (o, b) => { o.position.set(b.x, -0.02 + nf * FL, b.z); o.scale.set(b.s, b.s, b.s * 0.82); o.rotation.y = b.ry; return ["#b5482e", "#a8432a", "#c0573a", "#9c3f28"][Math.floor(hash(b.x, b.z * 9) * 4)]; }, { shadow: true, dens: false });
    }
  }
  // árboles: los de tus modelos (ranura "arbol") o, si no hay, árboles hechos en código
  {
    const bol = SP.bolivar; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; addTree(bol[0] + Math.cos(a) * 1.05, bol[1] + Math.sin(a) * 0.9, 0.55); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2; const x = RX + Math.cos(a) * 1.85, z = RZ + Math.sin(a) * 1.75; if (k.distPath(x, z) > 0.2 && !onRoad(x, z, 0.1)) addTree(x, z, 0.5); }
    // palmeras solo donde hay espacio libre detrás (son más altas que los árboles)
    const isPalm = (t, i) => i % 5 === 4 && t[3] / 2.6 >= 0.26;
    const trees = TREES.filter((t, i) => !isPalm(t, i)).slice(0, k.Q.fx >= 1 ? 90 : HI ? 60 : 36), palms = TREES.filter(isPalm).map(([x, y, z, sc]) => [x, y, z, sc / 2.6]).slice(0, HI ? 12 : 6);
    const [lx, lz] = SP.parque; for (let i = 0; i < 6; i++) { const a = 0.2 * Math.PI + (i / 5) * 0.6 * Math.PI; palms.push([lx + Math.cos(a) * 1.42, -0.02, lz + Math.sin(a) * 1.3, 0.42]); }   // solo del lado de adelante (no tapan casillas)
    slot(k, "arbol", trees.map(([x, y, z, s]) => ({ x, y, z, h: 1.0 * s, ry: hash(x, z) * 6 })), () => {
      const parts = []; for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(0.26, 1); g.translate(Math.cos(i * 2.1) * 0.14 * (i ? 1 : 0), 0.72 + (i ? 0 : 0.12) + hash(i, 1) * 0.06, Math.sin(i * 2.1) * 0.14 * (i ? 1 : 0)); parts.push(g); }
      const t = k.inst(new THREE.CylinderGeometry(0.04, 0.065, 0.65, 6).translate(0, 0.32, 0), S("#5a4030"), trees, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
      const c = k.inst(k.merge(parts), S("#ffffff", { roughness: 0.95 }), trees, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i * 1.7; const r = hash(i, 4); return r > 0.93 ? "#c97aa0" : r > 0.87 ? "#d8b23a" : ["#3d6a2c", "#4a7a34", "#35602a", "#56843a"][i % 4]; }, { shadow: true });
      return [t, c];
    });
    slot(k, "palmera", palms.map(([x, y, z, s]) => ({ x, y, z, h: 2.4 * s, ry: hash(z, x) * 6 })), () => track(() => k.chaguaramos(palms)));
  }
  // ---------------- complejo colonial con patio (como el Panteón / casco histórico)
  {
    const [cx, cz] = SP.colonial, W2 = 2.0, D2 = 1.8, T = 0.34, Hh = 0.3;
    const wall = S("#f1e6cf", { map: FAC.col, roughness: 0.9 }), roofC = S("#b5482e", { map: tileTex, roughness: 0.85, flatShading: true });
    const wing = (x, z, len, dep, alongZ) => {                          // ala del edificio con su techo de tejas a dos aguas
      const g = new THREE.BoxGeometry(len, Hh, dep).translate(0, Hh / 2, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.4);
      const m = k.mesh(g, wall, { shadow: true }); m.position.set(x, -0.02, z); m.rotation.y = alongZ ? Math.PI / 2 : 0;
      const r = k.mesh(gable.clone().scale(len / 1.08, 0.6, dep * 1.2 / 1.07), roofC, { shadow: true }); r.position.set(x, Hh - 0.02, z); r.rotation.y = alongZ ? Math.PI / 2 : 0;
    };
    wing(cx, cz - D2 / 2 + T / 2, W2, T, false); wing(cx, cz + D2 / 2 - T / 2, W2, T, false);
    wing(cx - W2 / 2 + T / 2, cz, D2 - 2 * T, T, true); wing(cx + W2 / 2 - T / 2, cz, D2 - 2 * T, T, true);
    const patio = k.mesh(new THREE.PlaneGeometry(W2 - 2 * T, D2 - 2 * T).rotateX(-Math.PI / 2), S("#6f9248", { roughness: 1 })); patio.position.set(cx, 0.0, cz);
    const dome = k.mesh(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), S("#d9c9a8", { roughness: 0.6 }), { shadow: true }); dome.position.set(cx, Hh + 0.1, cz + D2 / 2 - T / 2);
    const drum = k.mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 16), S("#efe4cc")); drum.position.set(cx, Hh + 0.05, cz + D2 / 2 - T / 2);
  }
  // ---------------- puente sobre la autopista (como en la maqueta)
  {
    const bx = 1.75, bz = 6.1, span = 2.7, Hb = 0.3, wid = 0.42;
    const arc = (u) => Hb * Math.sin(Math.PI * u);
    const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(bx - span / 2 + span * u, arc(u) + 0.03, bz)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const deck = k.mesh(new THREE.TubeGeometry(curve, 24, 0.035, 4).scale(1, 1, wid / 0.07), S("#cfc9bd", { roughness: 0.7 }), { shadow: true });
    for (const side of [-1, 1]) { const rail = pts.map((p) => p.clone().add(new THREE.Vector3(0, 0.09, side * wid / 2))); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 24, 0.012, 4), S("#f2eee6", { roughness: 0.5 })); }
    for (let i = 1; i < 8; i++) { const u = i / 8, x = bx - span / 2 + span * u; if (Math.abs(x - bx) < 0.55) continue; for (const side of [-1, 1]) { const p = k.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 4), S("#f2eee6")); p.position.set(x, arc(u) + 0.08, bz + side * wid / 2); } }
    for (const x of [bx - 0.62, bx + 0.62]) { const h = arc((x - (bx - span / 2)) / span) + 0.03; const pil = k.mesh(new THREE.BoxGeometry(0.1, h, wid * 0.8), S("#bdb6a8"), { shadow: true }); pil.position.set(x, h / 2 - 0.02, bz); }
  }

  // ---------------- POSTES DE LUZ con efecto de luz: bombillo encendido, halo y charco de luz en el suelo
  // (luz "pintada", barata para cualquier teléfono); en calidad media/alta, algunos además dan luz real.
  {
    const cand = [];
    for (const [x, z] of k.freeSpots(0.27, [X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3], 0.45, 0.4)) cand.push([x, z]);       // en la acera de las avenidas
    ROADS.forEach((r) => { const c = new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!r.loop), L = c.getLength(), n = Math.floor(L / 1.3);
      for (let i = 0; i <= n; i++) { const u = i / Math.max(1, n), p = c.getPointAt(u), t = c.getTangentAt(u), sd = i % 2 ? 1 : -1; cand.push([p.x - t.z * sd * (r.w / 2 + 0.13), p.z + t.x * sd * (r.w / 2 + 0.13)]); } });
    const LP = [], MAXL = k.Q.fx >= 1 ? 26 : HI ? 16 : 0, H0 = 0.46;          // en calidad baja no hay postes
    for (const [x, z] of cand) {
      if (LP.length >= MAXL) break;
      if (!inBoard(x, z) || k.distPath(x, z) < 0.24 || kept(x, z, 0.1) || !k.notReserved2([x, z]) || blocked(x, z, 0.12) || onRoad(x, z, 0.02)) continue;
      if (clearBack(x, z, 0.08) * HF < H0) continue;                     // tampoco tapan casillas
      if (LP.some(([a, b]) => Math.hypot(a - x, b - z) < 1.5)) continue;
      LP.push([x, z, hash(x, z) * Math.PI * 2]);
    }
    const pole = k.merge([new THREE.CylinderGeometry(0.011, 0.016, H0, 5).translate(0, H0 / 2, 0), new THREE.BoxGeometry(0.13, 0.012, 0.012).translate(0.06, H0, 0), new THREE.CylinderGeometry(0.03, 0.022, 0.025, 6).translate(0.12, H0 - 0.015, 0)]);
    const at = (o, [x, z, r]) => { o.position.set(x, -0.02, z); o.rotation.y = r; };
    k.inst(pole, S("#2a2f38", { roughness: 0.5, metalness: 0.6 }), LP, at, { shadow: true, dens: false });
    const tip = (x, z, r) => [x + Math.cos(r) * 0.12, z - Math.sin(r) * 0.12];
    k.inst(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff3c8", toneMapped: false }), LP, (o, [x, z, r]) => { const [bx, bz] = tip(x, z, r); o.position.set(bx, H0 - 0.04, bz); }, { shadow: false, dens: false });
    const glowT = k.tex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,226,160,1)"); gr.addColorStop(0.35, "rgba(255,200,110,.45)"); gr.addColorStop(1, "rgba(255,180,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
    const add = (o) => new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, ...o });
    // halo alrededor del bombillo (mira a la cámara) y charco de luz en el piso
    const halo = k.inst(new THREE.PlaneGeometry(0.22, 0.22), add({ opacity: 0.85 }), LP, (o, [x, z, r]) => { const [bx, bz] = tip(x, z, r); o.position.set(bx, H0 - 0.04, bz); o.rotation.x = -TILT; }, { shadow: false, dens: false });
    const pool = k.inst(new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), add({ opacity: 0.55 }), LP, (o, [x, z, r]) => { const [bx, bz] = tip(x, z, r); o.position.set(bx, 0.004, bz); }, { shadow: false, dens: false });
    halo.renderOrder = 3; pool.renderOrder = 2;
  }

  // ---------------- Esfera de Soto (varillas metálicas) en su redoma
  {
    const [ex, ez] = SP.esfera;
    const isl = k.mesh(new THREE.CylinderGeometry(RR - 0.38, RR - 0.32, 0.06, 32), S("#6f9248", { roughness: 1 })); isl.position.set(ex, 0.01, ez);
    own(k, "esfera", [{ x: ex, y: 0.02, z: ez, h: 1.45 }], () => {
      const base = k.mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.16, 20), S("#e8e4da")); base.position.set(ex, 0.1, ez);
      const rods = []; const R = 0.5;
      for (let i = 0; i < (HI ? 40 : 24); i++) { const a = (i / (HI ? 40 : 24)) * Math.PI * 2; const pts = []; for (let j = 0; j <= 10; j++) { const b = -Math.PI / 2 + (j / 10) * Math.PI; pts.push(new THREE.Vector3(Math.cos(b) * Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * Math.sin(a) * R)); } rods.push([new THREE.CatmullRomCurve3(pts), i]); }
      const out = [];
      const mats = [S("#c8302f", { metalness: 0.6, roughness: 0.35 }), S("#2a8a3a", { metalness: 0.6, roughness: 0.35 }), S("#dcdcd8", { metalness: 0.8, roughness: 0.25 })];
      for (let m = 0; m < 3; m++) { const geos = rods.filter(([, i]) => i % 3 === m).map(([c]) => new THREE.TubeGeometry(c, 16, 0.018, 4)); const mesh = new THREE.Mesh(k.merge(geos), mats[m]); mesh.position.set(ex, 0.66, ez); mesh.castShadow = k.Q.shadows; k.add(mesh); out.push(mesh); }
      const core = k.mesh(new THREE.SphereGeometry(0.2, 12, 8), S("#3a3a3a", { metalness: 0.7 })); core.position.set(ex, 0.66, ez); out.push(base, core);
      k.anim((t) => { out.slice(0, 3).forEach((m) => { m.rotation.y = t * 0.06; }); });
      return out;
    });
  }

  // ---------------- Fuente de Plaza Venezuela
  {
    const [fx, fz] = SP.fuente;
    const ring = k.mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 40).rotateX(Math.PI / 2), S("#ece8de", { roughness: 0.6 })); ring.position.set(fx, 0.06, fz);
    const water = k.mesh(new THREE.CircleGeometry(0.6, 32).rotateX(-Math.PI / 2), S("#2f7fae", { roughness: 0.05, metalness: 0.1, envMapIntensity: 1.5 })); water.position.set(fx, 0.07, fz);
    const jets = []; for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI * 2, r = i === 0 ? 0 : 0.33; const j = k.mesh(new THREE.ConeGeometry(0.04, 0.55, 8, 1, true).translate(0, 0.27, 0), new THREE.MeshStandardMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.55, roughness: 0.1 })); j.position.set(fx + Math.cos(a) * r, 0.07, fz + Math.sin(a) * r); if (!i) j.scale.set(1.5, 1.7, 1.5); jets.push(j); }
    k.anim((t) => jets.forEach((j, i) => { j.scale.y = (i ? 0.7 : 1.05) * (0.85 + Math.sin(t * 3 + i) * 0.15); }));
  }

  // ---------------- Plaza Bolívar (estatua ecuestre de bronce) y la Catedral
  {
    const [bx, bz] = SP.bolivar, bronze = S("#4a3a22", { metalness: 0.8, roughness: 0.35 });
    own(k, "estatua", [{ x: bx, y: -0.02, z: bz, h: 0.95, ry: 0 }], () => {
      const parts = [];
      const add = (g, m, x, y, z, rx = 0, rz = 0) => { const o = k.mesh(g, m, { shadow: true }); o.position.set(bx + x, y, bz + z); o.rotation.set(rx, 0, rz); parts.push(o); };
      add(new THREE.BoxGeometry(0.42, 0.34, 0.6), S("#e6e0d2"), 0, 0.17, 0);
      add(new THREE.CapsuleGeometry(0.075, 0.28, 4, 8).rotateX(Math.PI / 2), bronze, 0, 0.55, 0);
      add(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 6), bronze, 0, 0.68, 0.2, -0.6);
      add(new THREE.CapsuleGeometry(0.035, 0.09, 3, 6).rotateX(Math.PI / 2), bronze, 0, 0.78, 0.29);
      for (const [lx, lz, r] of [[-0.05, 0.14, -0.7], [0.05, 0.14, -0.7], [-0.05, -0.15, 0.1], [0.05, -0.15, 0.1]]) add(new THREE.CylinderGeometry(0.018, 0.015, 0.22, 5), bronze, lx, 0.41, lz, r);
      add(new THREE.CapsuleGeometry(0.045, 0.12, 3, 6), bronze, 0, 0.72, -0.03);
      add(new THREE.SphereGeometry(0.04, 8, 6), bronze, 0, 0.86, -0.03);
      add(new THREE.BoxGeometry(0.012, 0.2, 0.012), bronze, 0.06, 0.92, 0, 0, -0.3);
      return parts;
    });
    const [cx, cz] = SP.catedral;
    own(k, "catedral", [{ x: cx, y: -0.02, z: cz, h: 1.4, ry: Math.PI / 2 }], () => track(() => k.church(cx, -0.02, cz, 0.62, Math.PI / 2, { wall: "#efe6d2", roof: "#9a4a2e", accent: "#c9a24a" })));
  }

  // ---------------- Obelisco
  { const [ox, oz] = SP.obelisco; const b = k.mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), S("#d8d2c4")); b.position.set(ox, 0.04, oz); const ob = k.mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.5, 4), S("#f2eee6", { roughness: 0.5 }), { shadow: true }); ob.position.set(ox, 0.85, oz); ob.rotation.y = Math.PI / 4; }

  // ---------------- UCV
  {
    const [ux, uz] = SP.ucv;
    const bandTex = k.tex(256, 64, (g, w, h) => { g.fillStyle = "#efeae0"; g.fillRect(0, 0, w, h); for (let x = 4; x < w; x += 12) { g.fillStyle = "#34586f"; g.fillRect(x, 12, 8, 36); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x, 12, 8, 8); } }, true); bandTex.repeat.set(2, 1);
    own(k, "ucv", [{ x: ux - 0.3, y: -0.02, z: uz, h: 0.5 }], () => {
      const a = k.mesh(new THREE.BoxGeometry(1.5, 0.45, 0.55), S("#ffffff", { map: bandTex, roughness: 0.6 }), { shadow: true }); a.position.set(ux - 0.15, 0.22, uz - 0.25);
      const b = k.mesh(new THREE.BoxGeometry(0.55, 0.3, 0.9), S("#e2dccf"), { shadow: true }); b.position.set(ux - 0.65, 0.15, uz + 0.35);
      return [a, b];
    });
    const [rx, rz] = SP.reloj; const tw = k.mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), S("#f2eee6"), { shadow: true }); tw.position.set(rx, 0.65, rz);
    const clk = k.mesh(new THREE.CircleGeometry(0.07, 16), S("#1c1c22", { roughness: 0.3 })); clk.position.set(rx, 1.15, rz + 0.082);
  }

  // ---------------- Parque del Este: laguna y el barco
  {
    const [lx, lz] = SP.parque;
    const lake = k.mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), S("#2c6f96", { roughness: 0.06, metalness: 0.15, envMapIntensity: 1.6 })); lake.scale.set(1.22, 1, 1.12); lake.position.set(lx, 0.012, lz);
    const shore = k.mesh(new THREE.RingGeometry(1, 1.1, 48).rotateX(-Math.PI / 2), S("#cdbf9a", { roughness: 0.95 })); shore.scale.set(1.22, 1, 1.12); shore.position.set(lx, 0.014, lz);
    own(k, "barco", [], () => {
      const ship = new THREE.Group(), wood = S("#5a3418", { roughness: 0.7 }), dark = S("#3a2210", { roughness: 0.7 });
      // casco con proa afinada
      const hg = new THREE.BoxGeometry(0.34, 0.18, 0.95, 2, 2, 6), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) { const z = hp.getZ(i), y = hp.getY(i), t = Math.max(0, z / 0.475); hp.setX(i, hp.getX(i) * (1 - t * t * 0.75) * (y < 0 ? 0.75 : 1)); if (z < -0.4) hp.setY(i, y + 0.06); }
      hg.computeVertexNormals();
      const hull = new THREE.Mesh(hg, wood); hull.position.y = 0.11; ship.add(hull);
      const stern = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.24), dark); stern.position.set(0, 0.25, -0.34); ship.add(stern);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.03, 0.8), S("#c9a24a", { metalness: 0.5 })); stripe.position.set(0, 0.15, 0); ship.add(stripe);
      for (const [z, h, sw] of [[-0.22, 0.72, 0.3], [0.05, 0.92, 0.36], [0.3, 0.58, 0.26]]) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, h, 5), dark); m.position.set(0, 0.2 + h / 2, z); ship.add(m);
        const sg = new THREE.PlaneGeometry(sw, h * 0.38, 4, 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.cos((sp.getX(i) / sw) * Math.PI) * 0.035); sg.computeVertexNormals();
        for (const f of [0.42, 0.78]) { const s = new THREE.Mesh(sg, S("#efe6d0", { side: THREE.DoubleSide, roughness: 0.9 })); s.position.set(0, 0.2 + h * f, z + 0.015); s.rotation.y = Math.PI / 2; s.scale.setScalar(f > 0.5 ? 0.8 : 1); ship.add(s); }
      }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), S("#c8302f", { side: THREE.DoubleSide })); flag.position.set(0, 1.08, 0.08); flag.rotation.y = Math.PI / 2; ship.add(flag);
      ship.scale.setScalar(0.72); ship.rotation.y = 0.6; ship.position.set(lx, 0.02, lz + 0.4); ship.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; }); k.add(ship);
      k.anim((t) => { ship.rotation.z = Math.sin(t * 1.1) * 0.025; ship.position.y = 0.02 + Math.sin(t * 1.4) * 0.008; });
      return [ship];
    });
  }

  // ---------------- carros en las calles
  {
    const curves = ROADS.map((r) => new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0.01, z)), !!r.loop, "catmullrom", 0.2));
    // cada recorrido se calcula UNA vez (puntos y ángulos); en cada cuadro solo se lee la tabla
    const NS = 256, TAB = curves.map((c) => { const pts = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { const u = i / (NS - 1), p = c.getPointAt(u), t = c.getTangentAt(u); pts[i * 3] = p.x; pts[i * 3 + 1] = p.z; pts[i * 3 + 2] = Math.atan2(t.x, t.z); } return pts; });
    const every = k.Q.fx >= 1 ? 2.4 : HI ? 3.2 : 4.5, lanes = [];
    curves.forEach((c, ci) => { const L = c.getLength(), n = Math.max(2, Math.round(L / every)); for (let i = 0; i < n; i++) lanes.push({ ci, lo: ROADS[ci].w >= 0.8 && i % 4 > 1 ? 0.3 : 0.12, off: i / n + hash(ci, i) * 0.1, dir: i % 2 ? 1 : -1, L, sp: 0.6 + hash(i, ci) * 0.35 }); });
    const carGeo = k.merge([new THREE.BoxGeometry(0.16, 0.08, 0.3).translate(0, 0.07, 0), new THREE.BoxGeometry(0.13, 0.06, 0.15).translate(0, 0.14, -0.02)]);
    const cars = k.inst(carGeo, S("#ffffff"), lanes, (o, l, i) => { o.position.set(0, -5, 0); return ["#c8302f", "#2a6cd4", "#ddb220", "#ece8e0", "#299e4e", "#22242a"][i % 6]; }, { dens: false, shadow: false });
    const o = new THREE.Object3D();
    k.anim((t) => {
      for (let i = 0; i < lanes.length; i++) {
        const l = lanes[i], T = TAB[l.ci];
        let u = ((t * l.sp) / l.L + l.off) % 1; if (l.dir < 0) u = 1 - u;
        const f = u * (NS - 1), a = Math.floor(f), b = Math.min(NS - 1, a + 1), w = f - a;
        const x = T[a * 3] + (T[b * 3] - T[a * 3]) * w, z = T[a * 3 + 1] + (T[b * 3 + 1] - T[a * 3 + 1]) * w;
        const ang = T[a * 3 + 2] + (l.dir < 0 ? Math.PI : 0), side = l.lo * (l.dir > 0 ? 1 : -1), tx = Math.sin(T[a * 3 + 2]), tz = Math.cos(T[a * 3 + 2]);
        o.position.set(x - tz * side, 0.0, z + tx * side); o.rotation.set(0, ang, 0); o.updateMatrix(); cars.setMatrixAt(i, o.matrix);
      }
      cars.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- rótulos de zonas
  {
    const label = (txt, x, z, size = 0.24, rot = 0) => {
      const cv = document.createElement("canvas"); cv.width = 32 + txt.length * 26; cv.height = 64;
      const g = cv.getContext("2d"); g.fillStyle = "rgba(26,22,18,.86)";
      const r = 18; g.beginPath(); g.moveTo(r, 4); g.arcTo(cv.width - 4, 4, cv.width - 4, 60, r); g.arcTo(cv.width - 4, 60, 4, 60, r); g.arcTo(4, 60, 4, 4, r); g.arcTo(4, 4, cv.width - 4, 4, r); g.fill();
      g.font = 'bold 36px "Poppins",sans-serif'; g.fillStyle = "#f6efe0"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, cv.width / 2, 34);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const w = size * cv.width / 64;
      const m = k.mesh(new THREE.PlaneGeometry(w, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      m.rotation.set(-Math.PI / 2 + 0.35, rot, 0, "YXZ"); m.position.set(x, 0.12, z);
    };
    label("El Silencio", -9.0, 9.35, 0.22); label("San Bernardino", -2.4, 9.35, 0.22); label("El Valle", 5.4, 9.35, 0.22); label("El Hatillo", 11.75, 9.35, 0.2);
    label("Sabana Grande", -3.4, -9.5, 0.2); label("Altamira", 5.2, -9.5, 0.2);
    label("Plaza Bolívar", SP.bolivar[0], SP.bolivar[1] + 1.25, 0.22);
    label("Parque del Este", SP.parque[0] - 0.25, SP.parque[1] + 1.4, 0.2);
    label("Esfera de Soto", SP.esfera[0], SP.esfera[1] + 1.5, 0.22);
    label("Universidad Central de Venezuela (UCV)", SP.ucv[0], SP.ucv[1] + 0.85, 0.16);
  }

  return { sky: "linear-gradient(#78aee0, #c9e2f2 58%, #eef2f0)", hfn, env, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } } };   // matte, saturadas, con base oscura definida   // casillas de alto contraste
}
