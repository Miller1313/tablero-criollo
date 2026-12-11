// ============================================================================
// CARACAS (maqueta) — el tablero es la ilustración de la maqueta de Caracas (public/fondos/caracas-piso.jpg),
// enderezada para que la cámara inclinada del juego la vuelva a ver en perspectiva, con el Ávila, el hotel
// y el letrero detrás. Las casillas (mapa G) van por las calles y la grama sin pisar los monumentos.
// Alrededor, en 3D: a los lados la ciudad (edificios y árboles) y detrás de la montaña el mar de La Guaira,
// con su playa. El canto del tablero es de madera oscura, como la maqueta.
// Para cambiar el piso: reemplaza caracas-piso.jpg / caracas-piso-alfa.png (y sus versiones -1k).
// ============================================================================
export default function caracasfoto(k) {
  const { THREE, hash, fbm } = k;
  const HI = k.Q.terrain >= 150, ALTO = k.Q.fx >= 1;
  k.lights({ sky: "#dcecff", ground: "#8a9a86", hemi: 0.62, sun: "#fff1dc", sunI: 1.9, dir: [-11, 20, 12] });
  k.fog("#bcd6e6", 70, 160);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, GY = -0.05;
  const MC = new Map();
  const L = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) MC.set(key, new THREE.MeshLambertMaterial({ color, ...o })); return MC.get(key); };
  const hfn = () => -0.03;
  const COAST = Z0 - 6.5;                                              // la costa: detrás, el mar

  // ---------------- el tablero: la imagen de la maqueta (colores tal cual) con su máscara (montaña recortada)
  const EX0 = -12.8, EX1 = 12.8, EZ0 = -19, EZ1 = 9.9;
  const pisoM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const piso = k.mesh(new THREE.PlaneGeometry(EX1 - EX0, EZ1 - EZ0).rotateX(-Math.PI / 2), pisoM); piso.position.set((EX0 + EX1) / 2, -0.03, (EZ0 + EZ1) / 2); piso.renderOrder = -5;
  {
    const ld = new THREE.TextureLoader(), sfx = HI ? "" : "-1k"; let n = 0;
    const ready = () => { if (++n < 2) return; pisoM.opacity = 1; pisoM.needsUpdate = true; k.shadowsDirty && k.shadowsDirty(); };
    ld.load(`fondos/caracas-piso${sfx}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pisoM.map = t; ready(); });
    ld.load(`fondos/caracas-piso-alfa${sfx}.png`, (t) => { pisoM.alphaMap = t; ready(); });
  }
  // sombras de las casillas sobre la imagen
  if (k.Q.shadows) { const sh = k.mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.26 })); sh.position.y = -0.026; sh.receiveShadow = true; }
  // canto de madera oscura alrededor del tablero (como la maqueta)
  {
    const wood = L("#4a2e1c"), T = 0.14, H = 0.12;
    const bar = (w, d, x, z) => { const m = k.mesh(new THREE.BoxGeometry(w, H, d), wood, { shadow: true }); m.position.set(x, GY + H / 2 - 0.02, z); };
    bar(X1 - X0 + 2 * T, T, 0, Z1 + T / 2); bar(T, Z1 - Z0 + T, X0 - T / 2, (Z0 + Z1) / 2 + T / 2); bar(T, Z1 - Z0 + T, X1 + T / 2, (Z0 + Z1) / 2 + T / 2);
  }

  // ---------------- alrededor: suelo de ciudad a los lados y al frente; playa y mar detrás de la montaña
  {
    const W = 2048, H = 1024, AX0 = -48, AX1 = 48, AZ0 = COAST - 0.5, AZ1 = Z1 + 22;
    const px = (x) => ((x - AX0) / (AX1 - AX0)) * W, pz = (z) => ((z - AZ0) / (AZ1 - AZ0)) * H, pw = (v) => (v / (AX1 - AX0)) * W;
    const tex = k.tex(W, H, (g, w, h) => {
      g.fillStyle = "#8f9a86"; g.fillRect(0, 0, w, h);
      const B = pw(1.3);
      for (let x = 0; x < w; x += B) for (let z = 0; z < h; z += B) { const r = hash(x * 0.37, z * 0.71); g.fillStyle = r > 0.6 ? "#7fa55a" : r > 0.3 ? "#a9a69a" : "#b8b3a5"; g.fillRect(x + 2, z + 2, B - 4, B - 4); }
      g.strokeStyle = "#5d6066"; g.lineWidth = pw(0.5);                  // calles
      for (let x = -46; x <= 46; x += 5.2) { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), h); g.stroke(); }
      for (let z = AZ0 + 2; z <= AZ1; z += 4.6) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(w, pz(z)); g.stroke(); }
      g.strokeStyle = "rgba(240,240,230,.7)"; g.lineWidth = 1; g.setLineDash([pw(0.25), pw(0.2)]);
      for (let x = -46; x <= 46; x += 5.2) { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), h); g.stroke(); }
      for (let z = AZ0 + 2; z <= AZ1; z += 4.6) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(w, pz(z)); g.stroke(); }
      g.setLineDash([]);
      // la avenida de la costa y la playa (detrás de todo)
      g.fillStyle = "#e9d6a8"; g.fillRect(0, 0, w, pz(COAST + 0.9));
      g.fillStyle = "#5d6066"; g.fillRect(0, pz(COAST + 0.9), w, pw(0.7));
    }, false);
    tex.anisotropy = 4;
    const gm = k.mesh(new THREE.PlaneGeometry(AX1 - AX0, AZ1 - AZ0).rotateX(-Math.PI / 2), L("#ffffff", { map: tex }), { receive: true }); gm.position.set((AX0 + AX1) / 2, GY - 0.01, (AZ0 + AZ1) / 2); gm.renderOrder = -8;
    // el mar de La Guaira detrás de la costa
    k.water({ y: GY - 0.02, color: "#1f8fc0", opacity: 1, amp: 0.03, shine: 80 });
    const sea = k.mesh(new THREE.PlaneGeometry(300, 160).rotateX(-Math.PI / 2), L("#1c86b6")); sea.position.set(0, GY - 0.06, COAST - 3 - 80);
  }

  // ---------------- edificios y árboles a los lados (y una fila baja al frente), hechos en código
  {
    const facade = (kind) => k.tex(128, 128, (g, w, h) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
      if (kind === 0) { for (let y = 0; y < h; y += 32) { for (let x = 5; x < w; x += 25) { g.fillStyle = "#4a5c70"; g.fillRect(x, y + 7, 15, 15); } g.fillStyle = "#d8d3c8"; g.fillRect(0, y + 24, w, 5); } }
      else { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#5f7f9a"); gr.addColorStop(0.5, "#a9c6da"); gr.addColorStop(1, "#4f6a80"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#23303c"; g.lineWidth = 2; for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }
    });
    const roof = L("#9a968c"), FAC = [L("#ffffff", { map: facade(0) }), L("#ffffff", { map: facade(1) })];
    const geos = new Map(), geo = (nf) => { if (!geos.has(nf)) { const hh = nf * 0.32, g = new THREE.BoxGeometry(1, hh, 1).translate(0, hh / 2, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * nf / 4); geos.set(nf, g); } return geos.get(nf); };
    const B = [[], []], TR = [];
    const onStreet = (x, z) => { const mx = ((x + 46) % 5.2 + 5.2) % 5.2, mz = (((z - (COAST + 1.5)) % 4.6) + 4.6) % 4.6; return mx < 0.55 || mx > 4.65 || mz < 0.55 || mz > 4.05; };
    const N = ALTO ? 1 : HI ? 0.75 : 0.45;
    for (let x = -34; x <= 34; x += 1.15) for (let z = COAST + 1.6; z <= Z1 + 9; z += 1.15) {
      const jx = x + (hash(x, z) - 0.5) * 0.35, jz = z + (hash(z, x) - 0.5) * 0.35;
      const side = Math.abs(jx) > X1 + 0.9, front = jz > Z1 + 0.9;
      if ((!side && !front) || onStreet(jx, jz) || hash(jx * 3.3, jz * 1.7) > N) continue;
      const far = Math.max(Math.abs(jx) - X1, jz - Z1);
      if (front && Math.abs(jx) < X1 + 0.9) { if (hash(jx, jz * 2) < 0.6) TR.push([jx, GY, jz, 0.45 + hash(jx, jz) * 0.2]); continue; }   // al frente: árboles (no tapan nada)
      if (hash(jx * 1.9, jz * 2.3) < 0.35) { TR.push([jx, GY, jz, 0.5 + hash(jx, jz) * 0.3]); continue; }
      const s = 0.75 + hash(jz, jx) * 0.3, nf = Math.max(2, Math.min(14, Math.round(2 + far * 0.8 + hash(jx, jz * 5) * 6 - (jz > 4 ? 3 : 0))));
      B[hash(jx * 7, jz) > 0.75 ? 1 : 0].push({ x: jx, z: jz, s, nf, c: ["#f2efe8", "#ebe3d3", "#e2e8ec", "#f1e4d2", "#e9e4dc"][Math.floor(hash(jz, jx * 3) * 5)] });
    }
    B.forEach((list, kind) => {
      const groups = new Map(); list.forEach((b) => { if (!groups.has(b.nf)) groups.set(b.nf, []); groups.get(b.nf).push(b); });
      for (const [nf, Lb] of groups) k.inst(geo(nf), [FAC[kind], FAC[kind], roof, roof, FAC[kind], FAC[kind]], Lb, (o, b) => { o.position.set(b.x, GY, b.z); o.scale.set(b.s, 1, b.s * 0.9); return kind ? "#ffffff" : b.c; }, { shadow: false, dens: false });
    });
    const crown = new THREE.IcosahedronGeometry(0.42, 0).translate(0, 0.62, 0), trunk = new THREE.CylinderGeometry(0.04, 0.06, 0.4, 5).translate(0, 0.2, 0);
    k.inst(trunk, L("#5a4030"), TR, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: false, dens: false });
    k.inst(crown, L("#ffffff", { flatShading: true }), TR, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i; return ["#3d6a2c", "#4a7a34", "#35602a", "#56843a"][i % 4]; }, { shadow: false, dens: false });
    // palmeras en la playa
    const P = []; for (let x = -40; x <= 40; x += 2.6) if (Math.abs(x) > 3) P.push([x + (hash(x, 2) - 0.5), GY, COAST + 0.4 + hash(x, 5) * 0.4, 0.55]);
    k.palms(P.slice(0, ALTO ? 32 : 18));
  }
  // la cámara deja ver la montaña completa con el hotel
  const fitPts = [[4.8, 0, -19.2]];
  k.birds([{ sp: "guacamaya", n: 5, c: [0, -6], r: [11, 6], y: 4.2, speed: 0.22, pairs: true, seed: 1 }, { sp: "gaviota", n: 4, c: [0, -16], r: [14, 4], y: 3.5, speed: 0.28, seed: 3 }]);
  return { sky: "linear-gradient(#6aa8dc, #a9cdea 55%, #d6e6ee)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } } };
}
