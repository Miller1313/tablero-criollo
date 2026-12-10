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

export default function caracas(k) {
  const { THREE, hash, fbm, C } = k;
  const HI = k.Q.terrain >= 150;                                     // calidad media/alta: más detalle
  k.lights({ sky: "#dcecff", ground: "#5c564a", hemi: 0.5, sun: "#fff0d8", sunI: 2.05, dir: [-11, 20, 12] });
  k.fog("#dde8ee", 55, 120);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, ZB = -17;
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // materiales PBR compartidos
  const MC = new Map();
  const S = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) MC.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o })); return MC.get(key); };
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
    { w: 0.8, hw: true, pts: [[1.65, Z0], [1.6, -6], [1.45, -2.6], [RX + 0.9, RZ - RR + 0.2]] },
    { w: 0.8, hw: true, pts: [[RX + 0.7, RZ + RR - 0.1], [1.55, 2.4], [1.75, 5], [1.75, Z1]] },
    { w: 0.7, hw: true, pts: [[RX - RR + 0.1, RZ + 0.3], [-2.4, 1.0], [-4.2, 2.2], [-7.5, 4.6], [-9.2, 6], [X0, 6]] },
    { w: 0.62, hw: true, loop: true, pts: circle() },
    { w: 0.52, pts: [[X0, 9.1], [X1, 9.1]] },
    { w: 0.46, pts: [[X0, -9.52], [X1, -9.52]] },
  ];
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const onRoad = (x, z, pad = 0.15) => ROADS.some((r) => { for (let i = 0; i < r.pts.length - 1; i++) if (segD(x, z, r.pts[i], r.pts[i + 1]) < r.w / 2 + pad) return true; return false; });
  const SP = {
    esfera: [RX, RZ], fuente: [-5.1, 1.95], bolivar: [-9.6, 6.0], catedral: [-11.75, 5.95], ucv: [8.0, -5.7], reloj: [8.75, -5.15],
    parque: [11.8, 6.2], obelisco: [-6.9, -8.98], letrero: [-5.4, -10.75],
  };
  // registra lo que crea una función del kit para poder quitarlo si llega el .glb
  const SCN = k.add(new THREE.Group()).parent;
  const track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };
  const nearSP = (x, z, d) => Object.values(SP).some(([a, b]) => Math.hypot(a - x, b - z) < d);

  // ---------------- reflejo del cielo para los materiales (no en calidad baja)
  let env = null;
  if (HI) {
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
    g.fillStyle = "#b9b4a8"; g.fillRect(0, 0, w, h);
    const B = 46 * K;
    for (let gx = 0; gx < w; gx += B) for (let gz = 0; gz < h; gz += B) {
      const r = hash(gx, gz), x = gx + 4 * K, z = gz + 4 * K, s = B - 8 * K;
      if (r > 0.64) { g.fillStyle = "#6f9248"; g.fillRect(x, z, s, s); speck(g, x, z, s, s, 60 * K, ["#5a7a38", "#86a85a", "#4a6a30"], 0.5); }        // grama
      else { g.fillStyle = r > 0.32 ? "#a8a396" : "#c4bfb2"; g.fillRect(x, z, s, s); g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(x + s * 0.15, z + s * 0.15, s * 0.3, s * 0.25); }  // techos de la ciudad
    }
    speck(g, 0, 0, w, h, 9000 * K, ["#ffffff", "#5a5a5a"], 0.18);
    const blob = (x, z, rx, rz, c, tex = true) => { g.fillStyle = c; g.beginPath(); g.ellipse(px(x), pz(z), pw(rx), pw(rz), 0, 0, Math.PI * 2); g.fill(); if (tex) speck(g, px(x - rx), pz(z - rz), pw(rx * 2), pw(rz * 2), 400 * K, ["#5a7a38", "#86a85a"], 0.4); };
    blob(RX, RZ, 2.05, 1.95, "#6f9248"); blob(SP.fuente[0], SP.fuente[1], 0.95, 0.88, "#d4cec0", false); blob(SP.bolivar[0], SP.bolivar[1], 0.85, 0.5, "#d9d2c2", false);
    blob(SP.ucv[0], SP.ucv[1], 1.25, 1.05, "#6f9248"); g.fillStyle = "#6a8c44"; g.fillRect(px(10.95), pz(3.9), pw(1.65), pz(8.4) - pz(3.9));
    // calles: acera, bordillo, asfalto con textura, rayas
    const path = (r) => { g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)))); if (r.loop) g.closePath(); };
    g.lineCap = "round"; g.lineJoin = "round";
    for (const r of ROADS) { path(r); g.strokeStyle = "#d6d1c4"; g.lineWidth = pw(r.w + 0.22); g.stroke(); }
    for (const r of ROADS) { path(r); g.strokeStyle = "#8e897e"; g.lineWidth = pw(r.w + 0.06); g.stroke(); }
    for (const r of ROADS) { path(r); g.strokeStyle = r.hw ? "#3c3e43" : "#46484d"; g.lineWidth = pw(r.w); g.stroke(); }
    // grano del asfalto
    g.save(); for (const r of ROADS) { path(r); g.lineWidth = pw(r.w); g.strokeStyle = "rgba(255,255,255,.04)"; g.setLineDash([2 * K, 3 * K]); g.stroke(); } g.restore(); g.setLineDash([]);
    for (const r of ROADS) {
      path(r); g.setLineDash([pw(0.2), pw(0.16)]); g.strokeStyle = "rgba(240,240,236,.9)"; g.lineWidth = Math.max(1.5, pw(0.03)); g.stroke(); g.setLineDash([]);
      if (r.hw && !r.loop) { for (const off of [-1, 1]) { g.save(); g.translate(off * pw(r.w * 0.42), 0); path(r); g.strokeStyle = "rgba(240,240,236,.85)"; g.lineWidth = Math.max(1, pw(0.018)); g.stroke(); g.restore(); } }
    }
  }, false);
  groundTex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), S("#ffffff", { map: groundTex, roughness: 0.92 }));
  ground.position.set(0, -0.02, 0); ground.receiveShadow = k.Q.shadows; k.add(ground);

  // ---------------- el Ávila en 3D: solo si NO carga la imagen de fondo (respaldo)
  function avila3D() {
    MT = true;
    // ---------------- la montaña
    {
      const sx = HI ? 160 : 70, sz = Math.round(sx * 0.3);
      const g = new THREE.PlaneGeometry(X1 - X0, Z0 - ZB, sx, sz).rotateX(-Math.PI / 2); g.translate(0, 0, (Z0 + ZB) / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hfn(p.getX(i), Math.min(Z0 - 0.0001, p.getZ(i))));
      g.computeVertexNormals();
      const nr = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color(), A = C("#2f5a26"), B2 = C("#3f6e2e"), L = C("#5a7f3c"), R = C("#7a7465"), D = C("#22421e");
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * 0.8, z * 0.8); c.copy(A).lerp(B2, n); if (n > 0.62) c.lerp(L, 0.5); if (nr.getY(i) < 0.7) c.lerp(D, 0.45); if (nr.getY(i) < 0.5) c.lerp(R, 0.55); if (y < 0.15) c.lerp(C("#7f9a5a"), 0.6); cols.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(g, S("#ffffff", { vertexColors: true, roughness: 0.95 })); m.receiveShadow = k.Q.shadows; k.add(m);
      // bosque tupido: copas instanciadas con colores naturales (y algún apamate o araguaney)
      const spots = [], step = HI ? 0.34 : 0.55;
      for (let x = X0 + 0.3; x < X1 - 0.3; x += step) for (let z = ZB + 0.3; z < Z0 - 0.35; z += step) { const jx = x + (hash(x, z) - 0.5) * step, jz = z + (hash(z, x) - 0.5) * step, y = hfn(jx, jz); if (y > 0.25 && Math.hypot(jx - 1.2, jz + 14.3) > 1.7 && hash(jx * 7, jz * 3) > 0.12) spots.push([jx, y, jz, 0.28 + hash(jx, jz) * 0.25]); }
      const crown = new THREE.IcosahedronGeometry(0.5, 1); crown.scale(1, 0.85, 1);
      k.inst(crown, S("#ffffff", { roughness: 0.95 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + 0.32 * s, z); o.scale.setScalar(s); o.rotation.y = i; const r = hash(i, 9); return r > 0.97 ? "#c97aa0" : r > 0.94 ? "#d9b43a" : ["#2f5a26", "#3a6a2c", "#294f22", "#46773a", "#355f28"][i % 5]; }, { shadow: false });
    }
    // ---------------- Hotel Humboldt, antenas y teleférico
    const hx = 1.2, hz = -14.3, hy = hfn(hx, hz);
    {
      const winTex = k.tex(256, 128, (g, w, h) => { g.fillStyle = "#efebe4"; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 6; y += 10) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#2e4660"); gr.addColorStop(0.5, "#6f94b4"); gr.addColorStop(1, "#2e4660"); g.fillStyle = gr; g.fillRect(0, y, w, 5); } }, true);
      winTex.repeat.set(3, 1);
      slot(k, "hotel", [{ x: hx, y: hy, z: hz, h: 3.2 }], () => {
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
  walls(Z1, Z0, true);                                               // la maqueta termina en el borde trasero
  // ---------------- FONDO: imagen del Ávila (public/fondos/caracas.jpg) parada detrás del tablero.
  // Para cambiarla: reemplaza ese archivo por otra imagen con el mismo nombre (horizontal, ~16:9).
  // Si la imagen no carga, se construye el Ávila en 3D como antes.
  {
    const FW = 38, FH = FW * 756 / 1344;                                  // tamaño del cartel en el mundo (proporción de la imagen)
    const TILT = Math.atan2(18, 16.5);                                    // mismo ángulo que la cámara: la imagen se ve de frente
    const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH).translate(0, FH / 2, 0), mat);
    plane.rotation.x = -TILT; plane.position.set(0, -0.6, Z0 - 0.05); plane.renderOrder = -10; k.add(plane);
    const img = new Image();
    img.onload = () => {
      // pasa la imagen a un lienzo con bordes que se desvanecen (se funde con el cielo, sin cortes)
      const W = 2048, H = 1024, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
      g.drawImage(img, 0, 0, W, H);
      g.globalCompositeOperation = "destination-in";
      const fx = g.createLinearGradient(0, 0, W, 0); fx.addColorStop(0, "rgba(0,0,0,0)"); fx.addColorStop(0.07, "#000"); fx.addColorStop(0.93, "#000"); fx.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fx; g.fillRect(0, 0, W, H);
      const fy = g.createLinearGradient(0, 0, 0, H); fy.addColorStop(0, "rgba(0,0,0,0)"); fy.addColorStop(0.1, "#000"); fy.addColorStop(1, "#000");
      g.fillStyle = fy; g.fillRect(0, 0, W, H);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      mat.map = t; mat.opacity = 1; mat.needsUpdate = true;
      k.shadowsDirty && k.shadowsDirty();
    };
    img.onerror = () => { if (plane.parent) plane.parent.remove(plane); avila3D(); };
    img.src = "fondos/caracas.jpg";
  }

  // ---------------- texturas de fachadas (3 estilos) y techos
  const floors = 0.32;                                               // alto de un piso en unidades del mundo
  const facade = (style) => k.tex(128, 128, (g, w, h) => {
    if (style === 0) { g.fillStyle = "#e8e3d8"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = "#cfc8b8"; g.fillRect(0, y + 26, w, 6); for (let x = 6; x < w; x += 30) { g.fillStyle = "#3f5468"; g.fillRect(x, y + 6, 20, 16); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x, y + 6, 20, 5); g.fillStyle = "#f4f0e8"; g.fillRect(x - 1, y + 22, 22, 3); } } }                         // residencial con balcones
    else if (style === 1) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#5f7f9a"); gr.addColorStop(0.5, "#9ab8cc"); gr.addColorStop(1, "#4a6478"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a3440"; g.lineWidth = 2; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }  // oficinas de vidrio
    else { g.fillStyle = "#d9b48a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 8; x < w; x += 32) { g.fillStyle = "#2f3a44"; g.fillRect(x, y + 8, 14, 18); g.fillStyle = "#f2e6d0"; g.fillRect(x - 2, y + 26, 18, 3); } speck(g, 0, 0, w, h, 300, ["#b08a60", "#e8cca8"], 0.5); }                                      // edificio viejo
  });
  const FAC = [facade(0), facade(1), facade(2)];
  const roofTex = k.tex(64, 64, (g, w, h) => { g.fillStyle = "#8a867c"; g.fillRect(0, 0, w, h); speck(g, 0, 0, w, h, 200, ["#6a665c", "#a8a498"], 0.6); g.fillStyle = "#c8c4ba"; g.fillRect(8, 8, 14, 10); g.fillStyle = "#5a5a5a"; g.fillRect(40, 36, 10, 14); g.fillStyle = "#3a6a8a"; g.beginPath(); g.arc(44, 16, 6, 0, Math.PI * 2); g.fill(); }, false);
  const roofM = S("#ffffff", { map: roofTex, roughness: 0.9 });
  const FACM = FAC.map((t, i) => S("#ffffff", { map: t, roughness: i === 1 ? 0.2 : 0.8, metalness: i === 1 ? 0.35 : 0 }));
  // caja de edificio con la fachada repetida por pisos (no se estira) y techo aparte
  const bGeo = new Map();
  const buildingGeo = (hf) => { if (bGeo.has(hf)) return bGeo.get(hf); const h = hf * floors * 4, g = new THREE.BoxGeometry(1, h, 1).translate(0, h / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * hf); bGeo.set(hf, g); return g; };

  // ---------------- edificios
  {
    const list = [];
    const tryB = (x, z, s, hf, st) => { if (free(x, z, 0.32 + s * 0.35) && !onRoad(x, z, s * 0.6) && !nearSP(x, z, 1.0)) list.push({ x, z, s, hf, st }); };
    for (let z = -8.6; z <= 4.6; z += 0.72) { tryB(-11.85 + (hash(z, 1) - 0.5) * 0.25, z, 0.6 + hash(z, 2) * 0.22, 1 + Math.floor(hash(z, 3) * 4), Math.floor(hash(z, 9) * 3)); tryB(11.85 + (hash(z, 4) - 0.5) * 0.25, z, 0.6 + hash(z, 5) * 0.22, 1 + Math.floor(hash(z, 6) * 4), Math.floor(hash(z, 8) * 3)); }
    for (let x = -12.1; x <= 12.1; x += 0.66) { if (Math.abs(x - 1.65) < 0.9 || [-2.6, 5.5, -5.55].some((lx) => Math.abs(x - lx) < 1.5)) continue; tryB(x, -9.05, 0.44, 1, Math.floor(hash(x, 5) * 3)); }
    list.push({ x: -12.05, z: -9.3, s: 0.7, hf: 7, st: 0 }, { x: 12.05, z: -9.3, s: 0.7, hf: 6, st: 1 });
    // con modelos .glb: ajustados por ancho (cada uno conserva su altura) y con el frente mirando al centro
    const face = (b) => (b.x < -11 ? Math.PI / 2 : b.x > 11 ? -Math.PI / 2 : 0) + (hash(b.x, b.z) - 0.5) * 0.12;
    slot(k, "edificio", list.map((b) => ({ x: b.x, y: -0.02, z: b.z, w: b.s, h: b.hf * floors * 4, ry: face(b) })), () => {
      const out = [];
      const groups = new Map(); list.forEach((b) => { const key = b.hf + ":" + b.st; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(b); });
      for (const [key, L] of groups) { const [hf, st] = key.split(":").map(Number); out.push(k.inst(buildingGeo(hf), [FACM[st], FACM[st], roofM, roofM, FACM[st], FACM[st]], L, (o, b) => { o.position.set(b.x, -0.02, b.z); o.scale.set(b.s, 1, b.s * 0.85); o.rotation.y = (hash(b.x, b.z) - 0.5) * 0.25; }, { shadow: true, dens: false })); }
      return out;
    }, { fit: "w" });
  }
  // ---------------- árboles (tronco + copa de varias esferas, colores naturales)
  {
    const fl = k.freeSpots(0.6, [X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3], 0.7).map(([x, z]) => [x, -0.02, z, 0.45 + hash(x, z) * 0.25]).filter(([x, , z]) => !onRoad(x, z) && !nearSP(x, z, 0.75) && k.notReserved([x, 0, z]));
    const trees = fl.filter((_, i) => i % 4 !== 3).slice(0, 80), palms = fl.filter((_, i) => i % 4 === 3).slice(0, 18);
    slot(k, "arbol", trees.map(([x, y, z, s]) => ({ x, y, z, h: 1.15 * s, ry: hash(x, z) * 6 })), () => {
      const parts = []; for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(0.26, 1); g.translate(Math.cos(i * 2.1) * 0.14 * (i ? 1 : 0), 0.78 + (i ? 0 : 0.12) + hash(i, 1) * 0.06, Math.sin(i * 2.1) * 0.14 * (i ? 1 : 0)); parts.push(g); }
      const cg = k.merge(parts);
      const t = k.inst(new THREE.CylinderGeometry(0.045, 0.07, 0.7, 6).translate(0, 0.35, 0), S("#5a4030"), trees, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
      const c = k.inst(cg, S("#ffffff", { roughness: 0.95 }), trees, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i * 1.7; const r = hash(i, 4); return r > 0.9 ? "#c97aa0" : r > 0.82 ? "#d8b23a" : ["#3d6a2c", "#4a7a34", "#35602a", "#56843a"][i % 4]; }, { shadow: true });
      return [t, c];
    });
    slot(k, "palmera", palms.map(([x, y, z, s]) => ({ x, y, z, h: 2.6 * s, ry: hash(z, x) * 6 })), () => track(() => k.chaguaramos(palms)));
  }


  // ---------------- Esfera de Soto (varillas metálicas) en su redoma
  {
    const [ex, ez] = SP.esfera;
    const isl = k.mesh(new THREE.CylinderGeometry(RR - 0.38, RR - 0.32, 0.06, 32), S("#6f9248", { roughness: 1 })); isl.position.set(ex, 0.01, ez);
    slot(k, "esfera", [{ x: ex, y: 0.02, z: ez, h: 1.45 }], () => {
      const base = k.mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.16, 20), S("#e8e4da")); base.position.set(ex, 0.1, ez);
      // la esfera son cientos de varillas colgantes: aquí, un enrejado de meridianos metálicos de colores
      const rods = []; const R = 0.56;
      for (let i = 0; i < (HI ? 40 : 24); i++) { const a = (i / (HI ? 40 : 24)) * Math.PI * 2; const pts = []; for (let j = 0; j <= 10; j++) { const b = -Math.PI / 2 + (j / 10) * Math.PI; pts.push(new THREE.Vector3(Math.cos(b) * Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * Math.sin(a) * R)); } rods.push([new THREE.CatmullRomCurve3(pts), i]); }
      const out = [];
      const mats = [S("#c8302f", { metalness: 0.6, roughness: 0.35 }), S("#2a8a3a", { metalness: 0.6, roughness: 0.35 }), S("#dcdcd8", { metalness: 0.8, roughness: 0.25 })];
      for (let m = 0; m < 3; m++) { const geos = rods.filter(([, i]) => i % 3 === m).map(([c]) => new THREE.TubeGeometry(c, 16, 0.018, 4)); const mesh = new THREE.Mesh(k.merge(geos), mats[m]); mesh.position.set(ex, 0.78, ez); mesh.castShadow = k.Q.shadows; k.add(mesh); out.push(mesh); }
      const core = k.mesh(new THREE.SphereGeometry(0.2, 12, 8), S("#3a3a3a", { metalness: 0.7 })); core.position.set(ex, 0.78, ez); out.push(base, core);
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
    k.anim((t) => jets.forEach((j, i) => { j.scale.y = (i ? 1 : 1.7) * (0.85 + Math.sin(t * 3 + i) * 0.15); }));
  }
  // ---------------- Plaza Bolívar (estatua ecuestre de bronce) y la Catedral
  {
    const [bx, bz] = SP.bolivar, bronze = S("#4a3a22", { metalness: 0.8, roughness: 0.35 });
    slot(k, "estatua", [{ x: bx, y: -0.02, z: bz, h: 0.95, ry: 0 }], () => {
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
    slot(k, "catedral", [{ x: cx, y: -0.02, z: cz, h: 1.4, ry: Math.PI / 2 }], () => track(() => k.church(cx, -0.02, cz, 0.62, Math.PI / 2, { wall: "#efe6d2", roof: "#9a4a2e", accent: "#c9a24a" })));
  }
  // ---------------- Obelisco
  { const [ox, oz] = SP.obelisco; const b = k.mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), S("#d8d2c4")); b.position.set(ox, 0.04, oz); const ob = k.mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.5, 4), S("#f2eee6", { roughness: 0.5 }), { shadow: true }); ob.position.set(ox, 0.85, oz); ob.rotation.y = Math.PI / 4; }
  // ---------------- UCV
  {
    const [ux, uz] = SP.ucv;
    const bandTex = k.tex(256, 64, (g, w, h) => { g.fillStyle = "#efeae0"; g.fillRect(0, 0, w, h); for (let x = 4; x < w; x += 12) { g.fillStyle = "#34586f"; g.fillRect(x, 12, 8, 36); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x, 12, 8, 8); } }, true); bandTex.repeat.set(2, 1);
    slot(k, "ucv", [{ x: ux - 0.3, y: -0.02, z: uz, h: 0.5 }], () => {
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
    const lake = k.mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), S("#2c6f96", { roughness: 0.06, metalness: 0.15, envMapIntensity: 1.6 })); lake.scale.set(0.62, 1, 1.75); lake.position.set(lx, 0.01, lz);
    const shore = k.mesh(new THREE.RingGeometry(1, 1.08, 40).rotateX(-Math.PI / 2), S("#cdbf9a")); shore.scale.set(0.62, 1, 1.75); shore.position.set(lx, 0.012, lz);
    slot(k, "barco", [{ x: lx, y: 0.02, z: lz + 0.1, h: 1.15, ry: 0 }], () => {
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
      ship.position.set(lx, 0.02, lz + 0.1); ship.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; }); k.add(ship);
      k.anim((t) => { ship.rotation.z = Math.sin(t * 1.1) * 0.025; ship.position.y = 0.02 + Math.sin(t * 1.4) * 0.008; });
      return [ship];
    });
    k.palms([[lx - 0.55, 0, lz - 1.5, 0.45], [lx + 0.6, 0, lz - 0.9, 0.42], [lx + 0.6, 0, lz + 1.3, 0.45], [lx - 0.62, 0, lz + 1.6, 0.4]], { trunk: "#8a7a62", leaves: ["#3d6a2c", "#4a7a34"] });
  }
  // ---------------- El Hatillo
  slot(k, "casa", [{ x: 11.5, y: -0.02, z: 8.52, h: 0.33 }, { x: 12.15, y: -0.02, z: 8.52, h: 0.31 }], () => track(() => k.houses([[11.5, -0.02, 8.52, 0.36, 0, "#e8c86a"], [12.15, -0.02, 8.52, 0.34, 0, "#8fc0d8"]], { roof: "#9a4a2e" })));

  // ---------------- carros (pintura metalizada, vidrios oscuros, ruedas)
  {
    const curves = ROADS.map((r) => new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0.01, z)), !!r.loop, "catmullrom", 0.2));
    const lanes = []; curves.forEach((c, ci) => { const L = c.getLength(), n = Math.max(2, Math.round(L / 1.9)); for (let i = 0; i < n; i++) lanes.push({ c, off: i / n + hash(ci, i) * 0.1, dir: i % 2 ? 1 : -1, L, sp: 0.6 + hash(i, ci) * 0.35 }); });
    const body = new THREE.BoxGeometry(0.15, 0.06, 0.32).translate(0, 0.055, 0), hood = new THREE.BoxGeometry(0.15, 0.025, 0.1).translate(0, 0.095, 0.1);
    const cabin = new THREE.BoxGeometry(0.13, 0.055, 0.15).translate(0, 0.11, -0.03);
    const wheels = []; for (const x of [-0.075, 0.075]) for (const z of [-0.1, 0.1]) wheels.push(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 8).rotateZ(Math.PI / 2).translate(x, 0.032, z));
    const paint = k.merge([body, hood]), dark = k.merge([cabin, ...wheels]);
    const M = new THREE.Object3D();
    const cols = ["#b8202a", "#1f4f9a", "#d8d8d8", "#1c1c22", "#e8b830", "#f4f4f2", "#5a6a72"];
    const mk = (geo, mat, colored) => k.inst(geo, mat, lanes, (o, l, i) => { o.position.set(0, -5, 0); return colored ? cols[i % cols.length] : null; }, { dens: false });
    const cars = [mk(paint, S("#ffffff", { metalness: 0.55, roughness: 0.32 }), true), mk(dark, S("#15181c", { roughness: 0.25, metalness: 0.3 }), false)];
    const P = new THREE.Vector3(), T = new THREE.Vector3();
    k.anim((t) => {
      lanes.forEach((l, i) => {
        let u = ((t * l.sp) / l.L + l.off) % 1; if (l.dir < 0) u = 1 - u;
        l.c.getPointAt(u, P); l.c.getTangentAt(u, T); if (l.dir < 0) T.negate();
        const nx = -T.z * 0.13 * (l.dir > 0 ? 1 : -1), nz = T.x * 0.13 * (l.dir > 0 ? 1 : -1);
        M.position.set(P.x + nx, 0, P.z + nz); M.rotation.set(0, Math.atan2(T.x, T.z), 0); M.updateMatrix();
        cars[0].setMatrixAt(i, M.matrix); cars[1].setMatrixAt(i, M.matrix);
      });
      cars[0].instanceMatrix.needsUpdate = true; cars[1].instanceMatrix.needsUpdate = true;
    });
  }
  // ---------------- rótulos (el letrero de CARACAS ya viene en la imagen de fondo)
  {
    const label = (txt, x, z, size = 0.28) => {
      const cv = document.createElement("canvas"); cv.width = 32 + txt.length * 26; cv.height = 64; const g = cv.getContext("2d");
      g.fillStyle = "rgba(34,28,22,.88)"; const r = 16; g.beginPath(); g.moveTo(r, 4); g.arcTo(cv.width - 4, 4, cv.width - 4, 60, r); g.arcTo(cv.width - 4, 60, 4, 60, r); g.arcTo(4, 60, 4, 4, r); g.arcTo(4, 4, cv.width - 4, 4, r); g.fill();
      g.strokeStyle = "rgba(226,195,122,.7)"; g.lineWidth = 2; g.stroke();
      g.font = '600 36px "Poppins",sans-serif'; g.fillStyle = "#f6efe0"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, cv.width / 2, 34);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const w = size * cv.width / 64, m = k.mesh(new THREE.PlaneGeometry(w, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
      m.rotation.set(-Math.PI / 2 + 0.35, 0, 0, "YXZ"); m.position.set(x, 0.12, z);
    };
    label("El Silencio", -8.8, 9.55); label("San Bernardino", -2.2, 9.55); label("El Valle", 4.6, 9.55); label("El Hatillo", 11.2, 9.55, 0.24);
    label("Sabana Grande", -2.6, -9.0, 0.24); label("Altamira", 5.5, -9.0, 0.24); label("Chacao", 11.8, -1.6, 0.24); label("Mercedes", 11.8, 1.3, 0.24);
    label("Plaza Bolívar", SP.bolivar[0] - 0.1, SP.bolivar[1] + 0.62, 0.22); label("Plaza Bolívar", SP.obelisco[0] + 1.35, SP.obelisco[1], 0.22);
    label("Esfera de Soto", SP.esfera[0], SP.esfera[1] + 1.55, 0.24); label("Universidad Central de Venezuela (UCV)", SP.ucv[0] - 0.1, SP.ucv[1] + 0.9, 0.16);
    label("Parque del Este", SP.parque[0], SP.parque[1] - 2.05, 0.2); label("El Silencio", -11.8, 4.9, 0.2);
  }
  // ---------------- bruma en el Ávila y aves
  k.birds([{ sp: "guacamaya", n: 6, c: [0, -5], r: [11, 6], y: 4.2, speed: 0.22, pairs: true, seed: 1 }, { sp: "guacamayaAzul", n: 2, c: [-3, -1], r: [9, 6], y: 3.2, speed: 0.25, pairs: true, seed: 5 }, { sp: "loro", n: 3, c: [5, 2], r: [7, 5], y: 2.6, speed: 0.35, seed: 9 }]);
  return {
    sky: "linear-gradient(#78a6cc, #a9c6dc 45%, #dfe6e8)", hfn, env,
    // casillas mate (pintura sobre resina) y escaleras de madera, como en la referencia
    look: { tileRough: 0.72, faceRough: 0.6, tileDark: 0.55, sat: 0.84, rail: "#a8774a", rungs: ["#c89a62", "#b08452"] },
  };
}
