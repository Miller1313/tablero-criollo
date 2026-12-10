// ============================================================================
// CARACAS · Distrito Capital — el tablero como una maqueta (solo el tablero, sin mesa):
// el Ávila detrás con el teleférico, mirador y Hotel Humboldt, autopistas con carros y
// puentes, la Esfera de Soto en su redoma, la fuente central, la Plaza Bolívar con su
// estatua y la Catedral, la UCV con su reloj, el Parque del Este con el barco, El Hatillo,
// edificios en "falso 3D", árboles de colores y los rótulos de cada zona. Todo instanciado/agrupado para Android.
// Las casillas, escaleras, túneles y mazos los pone el motor 3D encima (no se tocan).
// ============================================================================
export default function caracas(k) {
  const { THREE, hash, fbm, C } = k;
  k.lights({ sky: "#dbeeff", ground: "#5c5c4a", hemi: 0.58, sun: "#ffe8bd", sunI: 1.95, dir: [-10, 22, 12] });
  k.fog("#cde4f4", 55, 125);
  const lin = (c) => new THREE.Color(c);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, ZB = -17.5;
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------------- el Ávila (Waraira Repano) con más volumen detrás del tablero
  const avila = (x, z) => {
    const t = Math.max(0, Math.min(1, (Z0 - z) / (Z0 - ZB)));
    const rise = sm(0, 0.45, t);
    const ridge = 6.2 + fbm(x * 0.15 + 3, z * 0.14) * 3.1 - Math.pow(x / 15.5, 2) * 2.4;
    return Math.max(0, ridge * rise * (1 - 0.14 * sm(0.78, 1, t)));
  };
  const hfn = (x, z) => { if (x < X0 || x > X1 || z > Z1 || z < ZB) return -0.75; if (z >= Z0) return -0.02; return avila(x, z) - 0.02; };
  const inBoard = (x, z) => x > X0 + 0.12 && x < X1 - 0.12 && z > Z0 + 0.12 && z < Z1 - 0.12;
  const free = (x, z, d = 0.5) => inBoard(x, z) && k.distPath(x, z) > d && k.notReserved2([x, z]);

  // ---------------- autopistas y calles
  const RX = 0.35, RZ = -0.35, RR = 1.2;
  const circle = (n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [RX + Math.cos(a) * RR, RZ + Math.sin(a) * RR];
  });
  const ROADS = [
    { w: 0.82, hw: true, pts: [[1.45, Z0], [1.35, -6.2], [1.1, -2.7], [RX + 0.85, RZ - RR + 0.15]] },
    { w: 0.82, hw: true, pts: [[RX + 0.65, RZ + RR - 0.1], [1.45, 2.5], [1.8, 5.6], [2.1, Z1]] },
    { w: 0.75, hw: true, pts: [[RX - RR + 0.1, RZ + 0.25], [-2.8, 1.4], [-5.4, 3.3], [-8.4, 5.6], [X0, 6.4]] },
    { w: 0.62, hw: true, loop: true, pts: circle() },
    { w: 0.52, pts: [[X0, 8.9], [X1, 8.9]] },
    { w: 0.48, pts: [[X0, -9.45], [X1, -9.45]] },
  ];
  const segD = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const onRoad = (x, z, pad = 0.15) => ROADS.some((r) => {
    for (let i = 0; i < r.pts.length - 1; i++) if (segD(x, z, r.pts[i], r.pts[i + 1]) < r.w / 2 + pad) return true;
    return false;
  });

  // ---------------- puntos de interés
  const SP = {
    esfera: [RX, RZ],
    fuente: [-2.45, 1.45],
    bolivar: [-9.8, 7.6],
    catedral: [-11.5, 6.8],
    ucv: [7.6, -5.4],
    reloj: [8.45, -4.9],
    parque: [7.4, 5.2],
    hatillo: [11.4, 8.6],
    letrero: [0.0, -10.85],
  };

  // ---------------- suelo de la ciudad con mayor contraste de maqueta
  const TW = 1024, TH = Math.round(TW * (Z1 - Z0) / (X1 - X0));
  const px = (x) => ((x - X0) / (X1 - X0)) * TW, pz = (z) => ((z - Z0) / (Z1 - Z0)) * TH, pw = (w) => (w / (X1 - X0)) * TW;
  const groundTex = k.tex(TW, TH, (g, w, h) => {
    g.fillStyle = "#b8b19e"; g.fillRect(0, 0, w, h);
    for (let gx = 0; gx < w; gx += 46) for (let gz = 0; gz < h; gz += 46) {
      const r = hash(gx, gz);
      g.fillStyle = r > 0.58 ? "#88b662" : r > 0.32 ? "#c7c0ae" : "#aaa390";
      g.fillRect(gx + 5, gz + 5, 36, 36);
    }
    g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 46) { g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, h); g.stroke(); }
    for (let gz = 0; gz < h; gz += 46) { g.beginPath(); g.moveTo(0, gz); g.lineTo(w, gz); g.stroke(); }

    const blob = (x, z, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(px(x), pz(z), pw(r), pw(r * 0.9), 0, 0, Math.PI * 2); g.fill(); };
    blob(RX, RZ, 1.9, "#73ad48");
    blob(SP.fuente[0], SP.fuente[1], 0.9, "#ddd5c0");
    blob(SP.bolivar[0], SP.bolivar[1], 0.85, "#d6ceba");
    blob(SP.ucv[0], SP.ucv[1], 1.15, "#7cb650");
    blob(SP.parque[0], SP.parque[1], 1.6, "#6da942");

    const path = (r) => { g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)))); if (r.loop) g.closePath(); };
    g.lineCap = "round"; g.lineJoin = "round";
    for (const r of ROADS) { path(r); g.strokeStyle = "#777368"; g.lineWidth = pw(r.w + 0.16); g.stroke(); }
    for (const r of ROADS) { path(r); g.strokeStyle = r.hw ? "#3a3d42" : "#494c52"; g.lineWidth = pw(r.w); g.stroke(); }
    for (const r of ROADS) {
      path(r); g.setLineDash([pw(0.22), pw(0.18)]); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = Math.max(1.5, pw(0.035)); g.stroke(); g.setLineDash([]);
      if (r.hw && !r.loop) { g.save(); g.strokeStyle = "#f2c230"; g.lineWidth = Math.max(1, pw(0.022)); g.translate(pw(0.05), 0); path(r); g.stroke(); g.restore(); }
    }
  }, false);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.position.set(0, -0.02, 0); ground.receiveShadow = k.Q.shadows; k.add(ground);

  // ---------------- la montaña (malla propia con colores de bosque y relieve marcado)
  {
    const sx = Math.max(44, Math.round(k.Q.terrain * 0.95)), sz = Math.max(16, Math.round(sx * 0.34));
    const g = new THREE.PlaneGeometry(X1 - X0, Z0 - ZB, sx, sz).rotateX(-Math.PI / 2); g.translate(0, 0, (Z0 + ZB) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hfn(p.getX(i), Math.min(Z0 - 0.0001, p.getZ(i))));
    g.computeVertexNormals();
    const nr = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color(), forest = C("#337d30"), dark = C("#225c24"), light = C("#5f9d3f"), rock = C("#7f7b6b");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      c.copy(forest).lerp(dark, fbm(x * 0.45, z * 0.45));
      if (y > 5.5) c.lerp(light, 0.32);
      if (nr.getY(i) < 0.64) c.lerp(rock, 0.42);
      if (y < 0.25) c.lerp(C("#88b662"), 0.45);
      cols.set([c.r * 0.84, c.g * 0.84, c.b * 0.84], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = k.Q.shadows; k.add(m);
  }

  // ---------------- costados de la maqueta (madera oscura)
  {
    const wood = new THREE.MeshLambertMaterial({ color: "#362214" }), B = -0.75, pos = [];
    const wall = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ay = hfn(ax, az) + 0.02, by = hfn(bx, bz) + 0.02; pos.push(ax, ay, az, bx, by, bz, ax, B, az, bx, by, bz, bx, B, bz, ax, B, az); } };
    const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * (i / n), a[1] + (b[1] - a[1]) * (i / n)]);
    const e = 0.001;
    wall(line([X0 + e, Z1 - e], [X1 - e, Z1 - e], 4));
    wall(line([X1 - e, Z1 - e], [X1 - e, ZB + e], 40));
    wall(line([X1 - e, ZB + e], [X0 + e, ZB + e], 40));
    wall(line([X0 + e, ZB + e], [X0 + e, Z1 - e], 40));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    k.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: "#362214", side: THREE.DoubleSide })));
    const rim = (w, d, x, z) => { const m = k.mesh(new THREE.BoxGeometry(w, 0.1, d), wood, { shadow: false }); m.position.set(x, 0.03, z); };
    rim(X1 - X0 + 0.16, 0.16, 0, Z1); rim(0.16, Z1 - Z0, X0, 0); rim(0.16, Z1 - Z0, X1, 0);
    const bottom = k.mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - ZB).rotateX(Math.PI / 2), wood); bottom.position.set(0, B, (Z1 + ZB) / 2);
  }

  // ---------------- Hotel Humboldt en la cima, mirador, antenas y teleférico
  const hx = 1.6, hz = -15.2, hy = hfn(hx, hz);
  const winTex = k.tex(128, 64, (g, w, h) => { g.fillStyle = "#eeeae2"; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 4; y += 8) { g.fillStyle = "#4a6f94"; g.fillRect(0, y, w, 4); } }, true);
  winTex.repeat.set(3, 1);
  const hum = k.mesh(new THREE.CylinderGeometry(0.66, 0.66, 3.0, 20), new THREE.MeshLambertMaterial({ map: winTex }), { shadow: true }); hum.position.set(hx, hy + 1.5, hz);
  const humTop = k.mesh(new THREE.CylinderGeometry(0.75, 0.7, 0.18, 20), k.lam("#f4f0e8")); humTop.position.set(hx, hy + 3.08, hz);
  const humBase = k.mesh(new THREE.BoxGeometry(2.1, 0.55, 1.05), k.lam("#e8e2d6"), { shadow: true }); humBase.position.set(hx + 0.4, hy + 0.25, hz + 0.5);

  const mx = -0.3, mz = -16.1, my = hfn(mx, mz);
  const mirBase = k.mesh(new THREE.BoxGeometry(1.0, 0.48, 0.75), k.lam("#d8d2c7"), { shadow: true }); mirBase.position.set(mx, my + 0.22, mz);
  const mirDeck = k.mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.2, 12), k.lam("#f2eee6"), { shadow: true }); mirDeck.position.set(mx, my + 0.98, mz);
  const mirTop = k.mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.24, 12), k.lam("#5e6872")); mirTop.position.set(mx, my + 1.64, mz);

  for (const [dx, dz, h] of [[3.2, -0.6, 2.6], [3.8, 0.3, 1.9], [-2.5, -0.8, 2.2]]) {
    const ax = hx + dx, az = hz + dz, ay = hfn(ax, az);
    const ant = k.mesh(new THREE.CylinderGeometry(0.03, 0.07, h, 5), k.lam("#e8e8e8")); ant.position.set(ax, ay + h / 2, az);
    const tip = k.mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: "#ff3a2a" })); tip.position.set(ax, ay + h, az);
  }

  {
    const s0 = [-8.6, -10.2], s1 = [hx - 0.9, hz + 0.75];
    const a = new THREE.Vector3(s0[0], hfn(...s0) + 0.85, s0[1]), b = new THREE.Vector3(s1[0], hfn(...s1) + 0.75, s1[1]);
    const station = (v, s) => {
      const st = k.mesh(new THREE.BoxGeometry(0.95 * s, 0.65 * s, 0.75 * s), k.lam("#e9e3d6"), { shadow: true }); st.position.set(v.x, v.y - 0.55, v.z);
      const rf = k.mesh(new THREE.BoxGeometry(1.05 * s, 0.09, 0.85 * s), k.lam("#b5482e")); rf.position.set(v.x, v.y - 0.2, v.z);
    };
    station(a, 1); station(b, 0.95);
    const lines = [-0.13, 0.13].map((o) => new THREE.LineCurve3(a.clone().add(new THREE.Vector3(0, 0, o)), b.clone().add(new THREE.Vector3(0, 0, o))));
    lines.forEach((c) => k.mesh(new THREE.TubeGeometry(c, 1, 0.016, 4), k.lam("#2a2a2a")));
    for (const u of [0.3, 0.58, 0.82]) {
      const p = lines[0].getPoint(u), gy = hfn(p.x, p.z), hgt = p.y - gy + 0.1;
      const t = k.mesh(new THREE.CylinderGeometry(0.04, 0.09, hgt, 4), k.lam("#9a9a9a")); t.position.set(p.x, gy + hgt / 2, p.z + 0.13);
      const arm = k.mesh(new THREE.BoxGeometry(0.06, 0.05, 0.42), k.lam("#9a9a9a")); arm.position.set(p.x, p.y + 0.05, p.z);
    }
    const N = 10, cab = k.inst(new THREE.BoxGeometry(0.22, 0.18, 0.18).translate(0, -0.12, 0), k.lam("#ffffff"), Array.from({ length: N }, (_, i) => i), (o) => { o.position.set(0, -5, 0); }, { dens: false });
    for (let i = 0; i < N; i++) cab.setColorAt(i, lin(i % 3 === 1 ? "#ffd23d" : "#e8394a"));
    const o = new THREE.Object3D();
    k.anim((t) => {
      for (let i = 0; i < N; i++) {
        const up = i % 2 === 0, L = lines[up ? 0 : 1], u = (t * 0.025 + i / N) % 1, p = L.getPoint(up ? u : 1 - u);
        o.position.set(p.x, p.y, p.z); o.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); o.updateMatrix(); cab.setMatrixAt(i, o.matrix);
      }
      cab.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- bosque del Ávila (árboles instanciados)
  {
    const spots = [];
    for (let x = X0 + 0.5; x < X1 - 0.4; x += 0.55) for (let z = ZB + 0.4; z < Z0 - 0.5; z += 0.55) {
      const jx = x + (hash(x, z) - 0.5) * 0.4, jz = z + (hash(z, x) - 0.5) * 0.4;
      const y = hfn(jx, jz);
      if (y > 0.35 && hash(jx * 3, jz * 3) > 0.22 && Math.hypot(jx - hx, jz - hz) > 1.7 && Math.hypot(jx - mx, jz - mz) > 1.3) {
        spots.push([jx, y, jz, 0.45 + hash(jx, jz) * 0.35]);
      }
    }
    k.roundTrees(spots, ["#2b772e", "#3b8c36", "#236328", "#4b9637", "#e85d9c", "#f2c230"], "#4a2e18", 0.78);
  }

  // ---------------- puentes elevados sobre las autopistas centrales
  {
    const bridge = (x, z, w, d, rotY = 0) => {
      const g = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), k.lam("#d8d3c8")); deck.position.y = 0.34; g.add(deck);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), k.lam("#b8b3a8")); railL.position.set(0, 0.4, -d / 2 + 0.02); g.add(railL);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), k.lam("#b8b3a8")); railR.position.set(0, 0.4, d / 2 - 0.02); g.add(railR);
      for (const px0 of [-w * 0.35, w * 0.35]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), k.lam("#9e998e")); pil.position.set(px0, 0.17, 0); g.add(pil);
      }
      g.position.set(x, 0, z); g.rotation.y = rotY;
      g.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; });
      k.add(g);
    };
    bridge(1.4, -4.4, 0.55, 1.35, 0);
    bridge(1.65, 3.8, 0.55, 1.35, 0);
  }

  // ---------------- La Esfera de Soto en su redoma
  {
    const [ex, ez] = SP.esfera;
    const isl = k.mesh(new THREE.CylinderGeometry(RR - 0.38, RR - 0.32, 0.08, 28), k.lam("#73ad48")); isl.position.set(ex, 0.02, ez);
    const base = k.mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 16), k.lam("#f0ece2")); base.position.set(ex, 0.13, ez);
    const sg = new THREE.SphereGeometry(0.55, 28, 16), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), cc = new THREE.Color();
    for (let i = 0; i < sp.count; i++) {
      const a = Math.atan2(sp.getZ(i), sp.getX(i)), b = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 28);
      cc.set(b % 3 === 0 ? "#d8262a" : b % 3 === 1 ? "#2a9a3a" : "#f4f0e6");
      sc.set([cc.r, cc.g, cc.b], i * 3);
    }
    sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
    const sph = k.mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { shadow: true }); sph.position.set(ex, 0.78, ez);
    k.anim((t) => { sph.rotation.y = t * 0.08; });
  }

  // ---------------- Fuente central
  {
    const [fx, fz] = SP.fuente;
    const ring = k.mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 26, 1, true), k.lam("#f4f0e8", { side: THREE.DoubleSide })); ring.position.set(fx, 0.06, fz);
    const water = k.mesh(new THREE.CircleGeometry(0.6, 26).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: "#3fa9e0", shininess: 80, specular: new THREE.Color("#ffffff") })); water.position.set(fx, 0.1, fz);
    const jets = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, r = i === 0 ? 0 : 0.32;
      const j = k.mesh(new THREE.ConeGeometry(0.05, 0.65, 6).translate(0, 0.32, 0), new THREE.MeshBasicMaterial({ color: "#e8f8ff", transparent: true, opacity: 0.75 }));
      j.position.set(fx + Math.cos(a) * (i ? r : 0), 0.1, fz + Math.sin(a) * (i ? r : 0));
      if (!i) j.scale.set(1.45, 1.75, 1.45);
      jets.push(j);
    }
    k.anim((t) => jets.forEach((j, i) => { j.scale.y = (i ? 1 : 1.75) * (0.85 + Math.sin(t * 3 + i) * 0.15); }));
  }

  // ---------------- Plaza Bolívar: estatua ecuestre y la Catedral
  {
    const [bx, bz] = SP.bolivar, bronze = k.lam("#5e4a2a");
    const ped = k.mesh(new THREE.BoxGeometry(0.42, 0.34, 0.6), k.lam("#e9e4d8"), { shadow: true }); ped.position.set(bx, 0.17, bz);
    const horse = k.mesh(new THREE.BoxGeometry(0.16, 0.16, 0.44), bronze, { shadow: true }); horse.position.set(bx, 0.55, bz);
    const neck = k.mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), bronze); neck.position.set(bx, 0.68, bz + 0.22); neck.rotation.x = -0.6;
    const head = k.mesh(new THREE.BoxGeometry(0.08, 0.08, 0.16), bronze); head.position.set(bx, 0.78, bz + 0.31);
    for (const [lx, lz, r] of [[-0.05, 0.16, -0.6], [0.05, 0.16, -0.6], [-0.05, -0.16, 0], [0.05, -0.16, 0]]) {
      const l = k.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4), bronze); l.position.set(bx + lx, 0.4, bz + lz); l.rotation.x = r;
    }
    const rider = k.mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 6), bronze); rider.position.set(bx, 0.72, bz - 0.02);
    const rh = k.mesh(new THREE.SphereGeometry(0.045, 8, 6), bronze); rh.position.set(bx, 0.86, bz - 0.02);
    const sword = k.mesh(new THREE.BoxGeometry(0.015, 0.2, 0.015), bronze); sword.position.set(bx + 0.06, 0.92, bz); sword.rotation.z = -0.3;
    const [cx, cz] = SP.catedral;
    k.church(cx, -0.02, cz, 0.62, Math.PI / 2, { wall: "#f4ead6", roof: "#b5482e", accent: "#d9b25a" });
  }

  // ---------------- UCV: edificio moderno y el Reloj
  {
    const [ux, uz] = SP.ucv;
    const bandTex = k.tex(128, 32, (g, w, h) => { g.fillStyle = "#f2efe8"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f6f9a"; for (let x = 4; x < w; x += 10) g.fillRect(x, 8, 7, 16); }, true); bandTex.repeat.set(2, 1);
    const ub = k.mesh(new THREE.BoxGeometry(1.5, 0.45, 0.55), new THREE.MeshLambertMaterial({ map: bandTex }), { shadow: true }); ub.position.set(ux - 0.15, 0.22, uz - 0.25);
    const ub2 = k.mesh(new THREE.BoxGeometry(0.55, 0.3, 0.9), k.lam("#e8e2d6"), { shadow: true }); ub2.position.set(ux - 0.65, 0.15, uz + 0.35);
    const [rx, rz] = SP.reloj;
    const tw = k.mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), k.lam("#f4f0e8"), { shadow: true }); tw.position.set(rx, 0.65, rz);
    const clk = k.mesh(new THREE.CircleGeometry(0.07, 14), new THREE.MeshBasicMaterial({ color: "#1c1c22" })); clk.position.set(rx, 1.15, rz + 0.082);
  }

  // ---------------- Parque del Este: laguna con el barco
  {
    const [lx, lz] = SP.parque;
    const lake = k.mesh(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: "#3a9fd0", shininess: 90, specular: new THREE.Color("#cfefff") })); lake.scale.set(0.62, 1, 1.65); lake.position.set(lx, 0.01, lz);
    const shore = k.mesh(new THREE.RingGeometry(1, 1.1, 30).rotateX(-Math.PI / 2), k.lam("#d8c9a0")); shore.scale.set(0.62, 1, 1.65); shore.position.set(lx, 0.012, lz);
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.95), k.lam("#6b3e1e")); hull.position.y = 0.1; ship.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.3), k.lam("#8a5a2e")); deck.position.set(0, 0.21, -0.32); ship.add(deck);
    for (const [z, h] of [[-0.25, 0.75], [0.05, 0.95], [0.32, 0.6]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, h, 4), k.lam("#4a2e18")); m.position.set(0, 0.18 + h / 2, z); ship.add(m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.34, h * 0.42), k.lam("#f6f0e0", { side: THREE.DoubleSide })); s.position.set(0, 0.2 + h * 0.6, z + 0.02); s.rotation.y = Math.PI / 2; ship.add(s);
    }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), k.lam("#e8394a", { side: THREE.DoubleSide })); flag.position.set(0, 1.12, 0.1); flag.rotation.y = Math.PI / 2; ship.add(flag);
    ship.position.set(lx, 0.02, lz + 0.1); ship.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; }); k.add(ship);
    k.anim((t) => { ship.rotation.z = Math.sin(t * 1.1) * 0.03; ship.position.y = 0.02 + Math.sin(t * 1.4) * 0.01; });
    k.palms([[lx - 0.55, 0, lz - 1.4, 0.45], [lx + 0.6, 0, lz - 0.85, 0.42], [lx + 0.6, 0, lz + 1.25, 0.45], [lx - 0.62, 0, lz + 1.5, 0.4]]);
  }

  // ---------------- El Hatillo: casitas coloniales de colores
  k.houses([
    [SP.hatillo[0] - 0.35, -0.02, SP.hatillo[1] - 0.35, 0.36, 0, "#ffd86a"],
    [SP.hatillo[0] + 0.3, -0.02, SP.hatillo[1] - 0.35, 0.34, 0, "#8fd0f0"],
    [SP.hatillo[0] - 0.35, -0.02, SP.hatillo[1] + 0.25, 0.34, 0, "#f29cb8"],
    [SP.hatillo[0] + 0.3, -0.02, SP.hatillo[1] + 0.25, 0.36, 0, "#9be09f"],
  ], { roof: "#b5482e" });

  // ---------------- edificios de la ciudad en "falso 3D" (fachada con relieve pintado + azotea + sombra base)
  {
    const btex = k.tex(128, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#f5f1e6");
      grad.addColorStop(0.85, "#e6dfd0");
      grad.addColorStop(1, "#c9c0ae");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      g.fillStyle = "rgba(90, 80, 68, 0.22)";
      for (let y = 36; y < h; y += 36) g.fillRect(0, y, w, 2);

      const cols = 4, padX = 10, gapX = 26, startY = 10, stepY = 24;
      for (let y = startY; y < h - 14; y += stepY) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * gapX;
          if (x + 16 > w - 6) continue;
          const lit = hash(x, y) > 0.72;

          g.fillStyle = "rgba(65, 58, 48, 0.35)";
          g.fillRect(x - 1, y - 1, 18, 14);

          g.fillStyle = lit ? "#ffe694" : "#496a8a";
          g.fillRect(x, y, 16, 12);

          g.fillStyle = "rgba(15, 22, 30, 0.32)";
          g.fillRect(x, y, 16, 2.5);
          g.fillRect(x, y, 2.5, 12);

          if (!lit) {
            g.fillStyle = "rgba(255, 255, 255, 0.22)";
            g.beginPath();
            g.moveTo(x + 4, y + 11);
            g.lineTo(x + 11, y + 2);
            g.lineTo(x + 14, y + 2);
            g.lineTo(x + 7, y + 11);
            g.closePath();
            g.fill();
          }
        }
      }

      const rGrad = g.createLinearGradient(w - 18, 0, w, 0);
      rGrad.addColorStop(0, "rgba(0,0,0,0)");
      rGrad.addColorStop(1, "rgba(0,0,0,0.22)");
      g.fillStyle = rGrad;
      g.fillRect(w - 18, 0, 18, h);
    }, true);

    const bmat = new THREE.MeshLambertMaterial({ map: btex });
    const list = [];
    const tryB = (x, z, s, h) => {
      if (free(x, z, 0.34 + s * 0.35) && !onRoad(x, z, s * 0.6) && !Object.values(SP).some(([a, b]) => Math.hypot(a - x, b - z) < 1.05)) {
        list.push([x, z, s, h]);
      }
    };

    for (let z = -7.8; z <= 4.6; z += 0.95) {
      tryB(-11.85 + (hash(z, 1) - 0.5) * 0.22, z, 0.52 + hash(z, 2) * 0.2, 0.8 + hash(z, 3) * 1.55);
      tryB(11.85 + (hash(z, 4) - 0.5) * 0.22, z, 0.52 + hash(z, 5) * 0.2, 0.8 + hash(z, 6) * 1.45);
    }
    list.push([-12.05, -8.8, 0.68, 2.7], [12.05, -8.8, 0.68, 2.4]);

    k.inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), bmat, list, (o, [x, z, s, h], i) => {
      o.position.set(x, -0.02, z);
      o.scale.set(s, h, s * 0.85);
      o.rotation.y = (hash(x, z) - 0.5) * 0.2;
      return ["#f7f3ea", "#ead8c0", "#d4e2ec", "#ebd0b8"][i % 4];
    }, { shadow: true });

    k.inst(new THREE.BoxGeometry(0.86, 0.08, 0.74).translate(0, 0.04, 0), k.lam("#cfc7b6"), list, (o, [x, z, s, h]) => {
      o.position.set(x, -0.02 + h, z);
      o.scale.set(s, 1, s * 0.85);
      o.rotation.y = (hash(x, z) - 0.5) * 0.2;
    }, { shadow: false });

    const techList = list.filter((_, i) => i % 2 === 0);
    k.inst(new THREE.BoxGeometry(0.32, 0.14, 0.26).translate(0, 0.07, 0), k.lam("#b9b09e"), techList, (o, [x, z, s, h]) => {
      o.position.set(x + (hash(x, 9) - 0.5) * s * 0.25, 0.06 + h, z + (hash(z, 9) - 0.5) * s * 0.2);
      o.scale.set(s * 0.8, 1, s * 0.8);
      o.rotation.y = (hash(x, z) - 0.5) * 0.2;
    }, { shadow: false });

    const shTex = k.tex(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "rgba(25, 22, 18, 0.34)";
      g.fillRect(6, 6, w - 12, h - 12);
    }, false);
    k.inst(
      new THREE.PlaneGeometry(1.18, 1.05).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }),
      list,
      (o, [x, z, s]) => {
        o.position.set(x, -0.014, z);
        o.scale.set(s, 1, s * 0.85);
        o.rotation.y = (hash(x, z) - 0.5) * 0.2;
      },
      { shadow: false }
    );
  }

  // ---------------- árboles de colores y chaguaramos en los huecos
  {
    const fl = k.freeSpots(0.6, [X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3], 0.7)
      .map(([x, z]) => [x, -0.02, z, 0.45 + hash(x, z) * 0.25])
      .filter(([x, , z]) => !onRoad(x, z) && !Object.values(SP).some(([a, b]) => Math.hypot(a - x, b - z) < 0.75) && k.notReserved([x, 0, z]));
    k.roundTrees(fl.filter((_, i) => i % 3 !== 2).slice(0, 70), ["#389434", "#4ea63b", "#e85d9c", "#f2c230", "#29802e"], "#6b4426", 0.62);
    k.chaguaramos(fl.filter((_, i) => i % 3 === 2).slice(0, 18));
  }

  // ---------------- carros que circulan por las autopistas y avenidas
  {
    const curves = ROADS.map((r) => new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0.01, z)), !!r.loop, "catmullrom", 0.2));
    const lanes = [];
    curves.forEach((c, ci) => {
      const L = c.getLength(), n = Math.max(2, Math.round(L / 2.2));
      for (let i = 0; i < n; i++) lanes.push({ c, ci, off: i / n + hash(ci, i) * 0.1, dir: i % 2 ? 1 : -1, L, sp: 0.6 + hash(i, ci) * 0.35 });
    });
    const body = new THREE.BoxGeometry(0.16, 0.08, 0.3).translate(0, 0.07, 0);
    const top = new THREE.BoxGeometry(0.13, 0.06, 0.15).translate(0, 0.14, -0.02);
    const carGeo = k.merge([body, top]);
    const cars = k.inst(carGeo, k.lam("#ffffff"), lanes, (o, l, i) => {
      o.position.set(0, -5, 0);
      return ["#e8394a", "#2f7ff0", "#f5c51c", "#ffffff", "#2fbf5a", "#1c1c22"][i % 6];
    }, { dens: false });
    const o = new THREE.Object3D(), P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3();
    k.anim((t) => {
      lanes.forEach((l, i) => {
        let u = ((t * l.sp) / l.L + l.off) % 1;
        if (l.dir < 0) u = 1 - u;
        l.c.getPointAt(u, P); l.c.getTangentAt(u, T);
        if (l.dir < 0) T.negate();
        N.set(-T.z, 0, T.x).multiplyScalar(0.13 * (l.dir > 0 ? 1 : -1));
        o.position.set(P.x + N.x, 0.0, P.z + N.z);
        o.rotation.set(0, Math.atan2(T.x, T.z), 0);
        o.updateMatrix();
        cars.setMatrixAt(i, o.matrix);
      });
      cars.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- rótulos de cada zona y el letrero central de CARACAS
  {
    const label = (txt, x, z, size = 0.25, rot = 0) => {
      const cv = document.createElement("canvas");
      cv.width = 32 + txt.length * 26; cv.height = 64;
      const g = cv.getContext("2d");
      g.fillStyle = "rgba(30,24,18,.88)";
      const r = 18;
      g.beginPath();
      g.moveTo(r, 4); g.arcTo(cv.width - 4, 4, cv.width - 4, 60, r);
      g.arcTo(cv.width - 4, 60, 4, 60, r);
      g.arcTo(4, 60, 4, 4, r);
      g.arcTo(4, 4, cv.width - 4, 4, r);
      g.fill();
      g.font = 'bold 38px "Poppins",sans-serif';
      g.fillStyle = "#fff6e0";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(txt, cv.width / 2, 34);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const w = size * cv.width / 64;
      const m = k.mesh(new THREE.PlaneGeometry(w, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      m.rotation.set(-Math.PI / 2 + 0.35, rot, 0, "YXZ");
      m.position.set(x, 0.12, z);
    };

    label("El Silencio", -10.8, 5.2, 0.22);
    label("Plaza Bolívar", SP.bolivar[0], SP.bolivar[1] + 0.72, 0.22);
    label("Sabana Grande", -3.2, -8.5, 0.24);
    label("Altamira", 6.2, -8.5, 0.24);
    label("Chacao", 11.4, -2.2, 0.22);
    label("Mercedes", 11.2, 1.4, 0.22);
    label("El Valle", 4.4, 4.6, 0.22);
    label("Parque del Este", SP.parque[0], SP.parque[1] + 1.95, 0.2);
    label("El Hatillo", SP.hatillo[0], SP.hatillo[1] + 0.75, 0.22);
    label("Esfera de Soto", SP.esfera[0], SP.esfera[1] + 1.48, 0.22);
    label("Universidad Central de Venezuela (UCV)", SP.ucv[0], SP.ucv[1] + 0.85, 0.16);

    // letrero central "CARACAS — Distrito Capital —" con la bandera en la falda del Ávila
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = 200;
    const g = cv.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 200);
    gr.addColorStop(0, "#5a3a22"); gr.addColorStop(1, "#3a2414");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 200);
    g.strokeStyle = "#e2c37a"; g.lineWidth = 8; g.strokeRect(6, 6, 500, 188);
    g.font = 'bold 92px "Archivo Black",sans-serif';
    g.fillStyle = "#f6e7bf"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText("CARACAS", 28, 112);
    g.font = '32px "Poppins",sans-serif';
    g.fillStyle = "#e8dcb8"; g.textAlign = "center";
    g.fillText("— Distrito Capital —", 220, 168);

    const fx0 = 420, fy0 = 40;
    [["#ffcc00", 0], ["#0038a8", 1], ["#cf142b", 2]].forEach(([c, i]) => {
      g.fillStyle = c; g.fillRect(fx0, fy0 + i * 22, 72, 22);
    });
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.15 + i * 0.1);
      g.beginPath();
      g.arc(fx0 + 36 + Math.cos(a) * 14, fy0 + 36 - Math.sin(a) * 8, 1.8, 0, Math.PI * 2);
      g.fill();
    }

    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
    const [sx, sz] = SP.letrero, sy = hfn(sx, sz);
    const board = k.mesh(new THREE.PlaneGeometry(3.5, 1.38), new THREE.MeshLambertMaterial({ map: st }));
    board.position.set(sx, sy + 1.45, sz); board.rotation.x = -0.14;
    const back = k.mesh(new THREE.BoxGeometry(3.6, 1.48, 0.08), k.lam("#2a1a10"), { shadow: true });
    back.position.set(sx, sy + 1.45, sz - 0.05); back.rotation.x = -0.14;
    for (const dx of [-1.35, 1.35]) {
      const p = k.mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), k.lam("#2a1a10"));
      p.position.set(sx + dx, sy + 0.45, sz - 0.08);
    }
  }

  // ---------------- vida: nubes en el Ávila, bruma y guacamayas
  k.clouds({ count: 6, y: 9.2, spread: 26, speed: 0.3, scale: 1.4 });
  k.particles({ count: 40, box: [-12, 12, 5, 8.5, -17, -11], color: "#ffffff", size: 3, drift: [0.35, 0, 0], wobble: 0.5, opacity: 0.14 });
  k.birds([
    { sp: "guacamaya", n: 6, c: [0, -5], r: [11, 6], y: 4.5, speed: 0.22, pairs: true, seed: 1 },
    { sp: "guacamayaAzul", n: 2, c: [-3, -1], r: [9, 6], y: 3.4, speed: 0.25, pairs: true, seed: 5 },
    { sp: "loro", n: 3, c: [5, 2], r: [7, 5], y: 2.8, speed: 0.35, seed: 9 },
  ]);

  return { sky: "linear-gradient(#5fa6e6, #b8def6 55%, #eef3f2)", hfn };
}
```[cite: 1, 2, 3, 4, 5]

Pruébalo así tal cual y me dices qué tal se ve al hacer zoom y en la vista general.
