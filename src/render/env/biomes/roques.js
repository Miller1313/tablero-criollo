// ============================================================================
// LOS ROQUES — archipiélago: toda la pantalla es mar turquesa; pequeñas islas de arena blanca bajo
// las casillas, con palmeras (las mismas de Caracas), palafitos, muelles, sombrillas, yates, veleros,
// lanchas, dos galeones, el faro sobre las rocas, corales de colores bajo el agua y el letrero
// de madera "LOS ROQUES" con la bandera.
// Regla de oro (igual que Caracas): nada tapa las casillas ni las fichas.
// ============================================================================
import { slot } from "../models.js";

export default function roques(k) {
  const { THREE, hash, fbm, C } = k;
  const HI = k.Q.terrain >= 150, ALTO = k.Q.fx >= 1;
  k.lights({ sky: "#c8f0ff", ground: "#f2e6c8", hemi: 0.62, sun: "#fff6e6", sunI: 1.75, dir: [-10, 20, 8] });
  k.fog("#7fd3df", 42, 95);                                            // el horizonte se funde con el mar
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8;
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const MC = new Map();
  const L = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) MC.set(key, new THREE.MeshLambertMaterial({ color, ...o })); return MC.get(key); };
  const WATER_Y = -0.13;
  const SCN = k.add(new THREE.Group()).parent, track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };

  // ---------------- islas: arena bajo las casillas (con canales de agua entre algunas) + islotes decorados
  // islotes SOLO en ciertos puntos (como en la referencia): formas irregulares deformadas con ruido;
  // el resto de las casillas queda sobre el agua cristalina.
  const ISLES = [                                                       // [x, z, radio x, radio z]
    [-4.6, -6.1, 3.3, 2.5], [6.6, -6.4, 3.1, 2.0], [-10.6, -0.6, 1.5, 3.6], [-0.4, -1.1, 2.6, 1.9], [8.6, 1.6, 2.5, 1.7],
    [-7.4, 5.6, 3.0, 2.1], [1.6, 6.0, 2.0, 1.8], [8.4, 7.3, 2.9, 1.5], [11.9, -8.8, 0.9, 1.0], [-11.7, 8.9, 1.2, 0.8],
  ];
  const isleV = (x, z) => {
    let v = -9;
    for (const [a, b, rx, rz] of ISLES) {
      const dx = (x - a) / rx, dz = (z - b) / rz, ang = Math.atan2(dz, dx);
      const wob = 0.28 * Math.sin(ang * 3 + a) + 0.16 * Math.sin(ang * 5 + b * 2) + (fbm(x * 0.55 + a, z * 0.55 + b) - 0.5) * 0.9;   // bordes irregulares, con bahías y puntas
      v = Math.max(v, 1 + wob * 0.55 - Math.hypot(dx, dz));
    }
    return v;
  };
  // la arena del islote "abraza" las casillas que están sobre él (un poco más ancha alrededor del recorrido)
  const land = (x, z) => { const iv = isleV(x, z); return iv > -0.35 ? Math.max(iv * 2.2, iv * 2.2 + (0.35 - k.distPath(x, z)) * 1.2) : iv * 2.2; };
  const hfn = (x, z) => {
    const v = land(x, z), floor = -0.78 + fbm(x * 0.35, z * 0.35) * 0.26;
    const f = sm(-0.35, 0.3, v);
    return floor + (-0.04 + Math.min(0.05, Math.max(0, v - 0.6) * 0.05) - floor) * f;
  };
  // colores de la referencia: arena dorada clara, orilla húmeda, agua turquesa cristalina sobre arena, azul más hondo
  const dry = C("#ead4a2"), dry2 = C("#e2c48c"), wetS = C("#d4b47c"), foam = C("#f4f1e4"), shallow = C("#8fe6d6"), mid = C("#2fc0c8"), deep = C("#0d78a6"), grass = C("#6fa53e");
  k.terrain(hfn, (c, x, y, z) => {
    if (y > WATER_Y + 0.04) { c.copy(dry).lerp(dry2, fbm(x * 1.3, z * 1.3)); const g = isleV(x, z); if (g > 0.3 && k.distPath(x, z) > 0.45) c.lerp(grass, Math.min(0.85, (g - 0.3) * 2.2) * sm(0.45, 0.7, fbm(x * 0.8 + 9, z * 0.8))); }
    else if (y > WATER_Y - 0.025) c.copy(foam);                         // espuma en la orilla
    else if (y > WATER_Y - 0.1) c.copy(wetS);
    else { const d = WATER_Y - 0.1 - y; c.copy(shallow).lerp(mid, Math.min(1, d / 0.25)); if (d > 0.25) c.lerp(deep, Math.min(1, (d - 0.25) / 0.35)); }
  }, { w: 34, d: 27, gain: 1 });
  // lecho marino lejano (fuera del tablero) y el mar
  const far = k.mesh(new THREE.PlaneGeometry(170, 170).rotateX(-Math.PI / 2), L("#0f7eaa")); far.position.y = -1.1;
  const wm = k.water({ y: WATER_Y, color: "#22b4d0", opacity: 0.34, amp: 0.018, shine: 120 });
  if (wm && wm.material) {                                              // reflejos de luz del fondo (cáusticas) en vez de rayas
    const caus = k.tex(256, 256, (g, w, h) => { g.fillStyle = "#e9f6f6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${0.25 + hash(i, 7) * 0.35})`; g.lineWidth = 1 + hash(i, 3) * 2.5; g.beginPath(); const x = hash(i, 1) * w, y = hash(i, 2) * h, r = 8 + hash(i, 4) * 22; g.ellipse(x, y, r, r * (0.5 + hash(i, 5) * 0.5), hash(i, 6) * 3, 0, Math.PI * (1 + hash(i, 8))); g.stroke(); } });
    caus.repeat.set(26, 26); wm.material.map = caus; wm.material.needsUpdate = true;
    k.anim((t) => { caus.offset.set(t * 0.006, -t * 0.004); });
  }

  // ---------------- utilidades: espacio libre y altura que no tapa casillas
  const clearBack = (x, z, half = 0.15) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 + 0.05) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
  const HF = 0.6, used = [];
  const blocked = (x, z, r) => used.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r);
  const onSand = (x, z) => hfn(x, z) > WATER_Y + 0.05;
  const ok = (x, z, h, r = 0.2) => k.distPath(x, z) > 0.3 && k.notReserved2([x, z]) && !blocked(x, z, r) && clearBack(x, z, r) * HF >= h;

  // ---------------- palmeras (las de tus modelos de Caracas, ranura "palmera"; si no, de código)
  {
    const P = [];
    for (const [x, z] of k.freeSpots(0.3, [X0 - 1.5, X1 + 1.5, Z0 - 1, Z1 + 1], 0.5)) {
      if (!onSand(x, z) || hash(x * 3, z * 5) < 0.2) continue;
      const s = Math.min(0.5, (clearBack(x, z, 0.15) * HF - 0.05) / 2.4);
      if (s < 0.26 || blocked(x, z, 0.3)) continue;
      P.push([x, hfn(x, z), z, s]); used.push([x, z, 0.3]);
    }
    const palms = P.slice(0, ALTO ? 95 : HI ? 65 : 34);
    slot(k, "palmera", palms.map(([x, y, z, s]) => ({ x, y, z, h: 2.4 * s, ry: hash(z, x) * 6 })), () => track(() => k.palms(palms)));
    const bush = []; for (const [x, z] of k.freeSpots(0.3, [X0, X1, Z0, Z1], 0.7)) if (onSand(x, z) && isleV(x, z) > 0.2 && !blocked(x, z, 0.2) && clearBack(x, z) * HF > 0.2) bush.push([x, hfn(x, z), z, 0.5 + hash(x, z) * 0.3]);
    k.bushes(bush.slice(0, HI ? 60 : 26), ["#4f9e3a", "#6fb648", "#3f8a34"], 0.22);
  }

  // ---------------- palafitos y chozas de palma (techo de paja)
  {
    const thatch = L("#c9a25e", { flatShading: true }), wallM = L("#b7834e"), post = L("#6b4a2c");
    const hut = (x, z, s, stilts) => {
      stilts = stilts || !onSand(x, z);                                  // si cae en el agua, va sobre pilotes (palafito)
      const y = stilts ? WATER_Y + 0.12 : hfn(x, z);
      if (stilts) { for (const [dx, dz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const p = k.mesh(new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.5, 5), post); p.position.set(x + dx * s, y - 0.2, z + dz * s); }
        const deck = k.mesh(new THREE.BoxGeometry(0.75 * s, 0.04, 0.75 * s), L("#a8794a"), { shadow: true }); deck.position.set(x, y, z); }
      const w = k.mesh(new THREE.CylinderGeometry(0.26 * s, 0.28 * s, 0.26 * s, 8), wallM, { shadow: true }); w.position.set(x, y + 0.13 * s, z);
      const r = k.mesh(new THREE.ConeGeometry(0.46 * s, 0.36 * s, 9), thatch, { shadow: true }); r.position.set(x, y + 0.42 * s, z); r.rotation.y = hash(x, z) * 3;
    };
    const list = [[-10.2, -6.4, 0.9, false], [-0.4, -1.3, 0.85, false], [6.4, 6.3, 0.8, false], [-9.5, 6.3, 0.75, false], [-6.5, -0.4, 0.7, false], [11.6, 0.9, 0.7, true], [-11.7, 1.2, 0.7, true], [3.6, 9.4, 0.7, true]];
    for (const [x, z, s, st] of list) { if (k.distPath(x, z) < 0.45 || !k.notReserved2([x, z]) || clearBack(x, z, 0.3) * HF < 0.62 * s) continue; hut(x, z, s, st); used.push([x, z, 0.5 * s]); }
  }
  // ---------------- muelles de madera
  {
    const plank = L("#9c6b3e"), pst = L("#5e3f22");
    const pier = (x, z, len, ang) => {
      const dx = Math.sin(ang), dz = Math.cos(ang);
      const d = k.mesh(new THREE.BoxGeometry(0.24, 0.03, len), plank, { shadow: true }); d.position.set(x + dx * len / 2, WATER_Y + 0.08, z + dz * len / 2); d.rotation.y = ang;
      for (let t = 0; t <= len; t += 0.4) for (const sd of [-1, 1]) { const p = k.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), pst); p.position.set(x + dx * t + dz * sd * 0.11, WATER_Y - 0.03, z + dz * t - dx * sd * 0.11); }
    };
    for (const [x, z, len, a] of [[-12.0, 1.2, 1.3, 0], [11.8, 0.9, 1.4, Math.PI], [-6.0, 9.0, 1.2, 0], [5.9, 9.1, 1.2, 0], [-11.4, -4.0, 1.1, Math.PI / 2 + 0.3], [12.0, -3.6, 1.0, -Math.PI / 2]]) if (k.distPath(x, z) > 0.3) pier(x, z, len, a);
  }
  // ---------------- sombrillas y tumbonas en la arena
  {
    const U = [];
    for (const [x, z] of k.freeSpots(0.35, [X0, X1, Z0, Z1], 0.9)) { if (!onSand(x, z) || hash(x * 9, z * 4) < 0.72 || !ok(x, z, 0.32, 0.18)) continue; U.push([x, hfn(x, z), z, hash(x, z)]); used.push([x, z, 0.2]); }
    const um = U.slice(0, HI ? 18 : 8);
    k.inst(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4).translate(0, 0.15, 0), L("#f4f0e8"), um, (o, [x, y, z]) => { o.position.set(x, y, z); }, { shadow: false, dens: false });
    k.inst(new THREE.ConeGeometry(0.16, 0.07, 8).translate(0, 0.3, 0), L("#ffffff", { flatShading: true }), um, (o, [x, y, z]) => { o.position.set(x, y, z); }, { shadow: true, dens: false });
    k.inst(new THREE.BoxGeometry(0.08, 0.02, 0.2).translate(0.12, 0.02, 0.05), L("#ffffff"), um, (o, [x, y, z, r]) => { o.position.set(x, y, z); o.rotation.y = r * 6; return ["#ff6b6b", "#3fa9f5", "#ffd23d", "#2fd08a"][Math.floor(r * 4)]; }, { shadow: false, dens: false });
  }

  // ---------------- corales, abanicos de mar y algas bajo el agua (se ven a través del agua clara)
  {
    const spots = [];
    for (const [x, z] of k.freeSpots(0.55, [X0 - 1, X1 + 1, Z0 - 1, Z1 + 1], 0.5)) { const y = hfn(x, z); if (y < WATER_Y - 0.25 && hash(x * 2.3, z * 1.9) > 0.45) spots.push([x, y, z, 0.6 + hash(x, z) * 0.7]); }
    const S2 = spots.slice(0, ALTO ? 260 : HI ? 160 : 70);
    const CORAL = ["#ff6f61", "#ffa94d", "#c86ad8", "#ffd23d", "#ff8fb8", "#4fd1a5", "#7aa8ff"];
    // corales cerebro (medias esferas) y ramificados (conos agrupados)
    k.inst(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1), L("#ffffff", { flatShading: true }), S2.filter((_, i) => i % 3 === 0), (o, [x, y, z, s], i) => { o.position.set(x, y - 0.02, z); o.scale.setScalar(s); return CORAL[i % CORAL.length]; }, { shadow: false, dens: false });
    const br = k.merge([0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(0.035, 0.28 + (i % 3) * 0.06, 5).translate(Math.cos(i * 1.3) * 0.07, 0.13, Math.sin(i * 1.3) * 0.07).rotateZ((i - 2) * 0.18)));
    k.inst(br, L("#ffffff", { flatShading: true }), S2.filter((_, i) => i % 3 === 1), (o, [x, y, z, s], i) => { o.position.set(x, y - 0.02, z); o.scale.setScalar(s); o.rotation.y = i; return CORAL[(i + 2) % CORAL.length]; }, { shadow: false, dens: false });
    // abanicos de mar (discos verticales morados) y algas
    k.inst(new THREE.CircleGeometry(0.16, 7, 0, Math.PI).translate(0, 0.02, 0), L("#ffffff", { side: THREE.DoubleSide }), S2.filter((_, i) => i % 3 === 2), (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i * 1.7; return i % 2 ? "#a04ad8" : "#ff7aa8"; }, { shadow: false, dens: false });
    k.rocks(spots.filter((_, i) => i % 7 === 3).slice(0, 30).map(([x, y, z, s]) => [x, y - 0.05, z, s * 0.9]), "#8f8a80", 0.2);
  }

  // ---------------- piedras que salen del agua
  {
    const R = [];
    for (const [x, z] of k.freeSpots(0.7, [X0 - 2, X1 + 2, Z0 - 1.5, Z1 + 1.5], 1.1)) {
      if (hfn(x, z) > WATER_Y - 0.08 || hash(x * 4.1, z * 2.7) < 0.55) continue;
      const s = 0.8 + hash(z, x) * 1.0; if (clearBack(x, z, 0.3) * HF < 0.18 * s) continue;
      R.push([x, WATER_Y - 0.12, z, s]); if (hash(x, z * 3) > 0.5) R.push([x + 0.28, WATER_Y - 0.15, z + 0.12, s * 0.6]);
    }
    k.rocks(R.slice(0, HI ? 40 : 20), "#8a8478", 0.26);
  }
  // ---------------- el faro sobre las rocas (esquina de arriba a la derecha)
  {
    const fx = 11.9, fz = -8.9, fy = hfn(fx, fz);
    k.rocks([[fx - 0.5, WATER_Y, fz + 0.3, 1.6], [fx + 0.4, WATER_Y, fz - 0.2, 1.4], [fx, WATER_Y, fz + 0.6, 1.2], [fx - 0.2, WATER_Y, fz - 0.5, 1.3]], "#7d766c", 0.3);
    k.lighthouse(fx, Math.max(fy, WATER_Y + 0.1), fz, 0.62);
  }

  // ---------------- barcos: yates, veleros, lanchas y dos galeones
  const boatsAll = [];
  {
    const white = L("#ffffff"), glass = L("#1f2f3f"), blue = L("#1f5fa8"), wood = L("#5a3418"), dark = L("#3a2210");
    const hullGeo = (len, wid, hgt) => { const g = new THREE.BoxGeometry(wid, hgt, len, 2, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i), t = Math.max(0, z / (len / 2)); p.setX(i, p.getX(i) * (1 - t * t * 0.8) * (y < 0 ? 0.7 : 1)); } g.computeVertexNormals(); return g; };
    const yacht = (x, z, ry, s) => {
      const g = new THREE.Group();
      const h = new THREE.Mesh(hullGeo(1.0, 0.32, 0.14), white); h.position.y = 0.05; g.add(h);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.025, 0.7), blue); stripe.position.set(0, 0.03, -0.05); g.add(stripe);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), white); c1.position.set(0, 0.17, -0.08); g.add(c1);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.4), glass); w1.position.set(0, 0.18, -0.08); g.add(w1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.22), white); c2.position.set(0, 0.26, -0.12); g.add(c2);
      g.position.set(x, WATER_Y, z); g.rotation.y = ry; g.scale.setScalar(s); k.add(g); boatsAll.push(g);
    };
    const sailboat = (x, z, ry, s) => {
      const g = new THREE.Group();
      const h = new THREE.Mesh(hullGeo(0.8, 0.24, 0.1), white); h.position.y = 0.04; g.add(h);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.9, 4), L("#d8d8d8")); m.position.set(0, 0.5, 0.05); g.add(m);
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.12, 0.05, 0, 0.92, 0.05, 0, 0.12, -0.32], 3)); sg.computeVertexNormals();
      const sl = new THREE.Mesh(sg, L("#fbfaf4", { side: THREE.DoubleSide })); g.add(sl);
      const jg = new THREE.BufferGeometry(); jg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.12, 0.09, 0, 0.85, 0.06, 0, 0.12, 0.36], 3)); jg.computeVertexNormals();
      g.add(new THREE.Mesh(jg, L("#f2f0e6", { side: THREE.DoubleSide })));
      g.position.set(x, WATER_Y, z); g.rotation.y = ry; g.scale.setScalar(s); k.add(g); boatsAll.push(g);
    };
    const galleon = (x, z, ry, s) => {
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo(0.95, 0.34, 0.18), wood); hull.position.y = 0.06; ship.add(hull);
      const stern = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.24), dark); stern.position.set(0, 0.2, -0.34); ship.add(stern);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.03, 0.8), L("#c9a24a")); stripe.position.set(0, 0.1, 0); ship.add(stripe);
      for (const [mz, h, sw] of [[-0.22, 0.72, 0.3], [0.05, 0.92, 0.36], [0.3, 0.58, 0.26]]) {
        const mm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, h, 5), dark); mm.position.set(0, 0.15 + h / 2, mz); ship.add(mm);
        const sg = new THREE.PlaneGeometry(sw, h * 0.36, 4, 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.cos((sp.getX(i) / sw) * Math.PI) * 0.035); sg.computeVertexNormals();
        for (const f of [0.42, 0.76]) { const sl = new THREE.Mesh(sg, L("#f4ecd8", { side: THREE.DoubleSide })); sl.position.set(0, 0.15 + h * f, mz + 0.015); sl.scale.setScalar(f > 0.5 ? 0.8 : 1); ship.add(sl); }
      }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), L("#c8302f", { side: THREE.DoubleSide })); flag.position.set(0, 1.03, 0.08); ship.add(flag);
      ship.position.set(x, WATER_Y - 0.03, z); ship.rotation.y = ry; ship.scale.setScalar(s); k.add(ship); boatsAll.push(ship);
    };
    // fuera de las casillas: a los lados, abajo y en la franja de arriba (donde no tapan nada)
    const place = (fn, x, z, ry, s, h) => { if (k.distPath(x, z) < 0.5 || hfn(x, z) > WATER_Y - 0.1 || clearBack(x, z, 0.4) * HF < h * s) return; fn(x, z, ry, s); };
    place(yacht, -13.6, -5.0, 0.4, 0.9, 0.35); place(yacht, 13.7, 2.6, -2.4, 0.9, 0.35); place(yacht, 4.4, 10.6, 1.3, 0.85, 0.35); place(yacht, -9.2, 10.4, -1.4, 0.8, 0.35);
    place(sailboat, -13.8, -1.0, 0.2, 0.9, 1.0); place(sailboat, 13.8, -4.8, 2.8, 0.9, 1.0); place(sailboat, 13.6, 6.0, -0.3, 0.85, 1.0); place(sailboat, -2.8, 10.8, 1.6, 0.8, 1.0);
    place(galleon, -13.7, 4.6, 0.3, 1.0, 1.1); place(galleon, 9.6, 10.9, -1.2, 0.9, 1.1);
    // lanchas que pasean dejando estela
    const speed = [];
    for (const [cx, cz, rx, rz, sp] of [[0, 11.2, 7, 0.6, 0.12], [-14.2, 1.5, 0.6, 5.5, 0.1], [14.2, 0, 0.6, 6, -0.09]]) {
      const g = new THREE.Group();
      const h = new THREE.Mesh(hullGeo(0.5, 0.16, 0.07), L(speed.length % 2 ? "#ff5a3c" : "#ffffff")); h.position.y = 0.03; g.add(h);
      const wk = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.7).rotateX(-Math.PI / 2).translate(0, 0.005, -0.5), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false })); g.add(wk);
      g.position.y = WATER_Y; k.add(g); speed.push([g, cx, cz, rx, rz, sp]);
    }
    k.anim((t) => {
      for (const [g, cx, cz, rx, rz, sp] of speed) { const a = t * sp, x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz; g.position.x = x; g.position.z = z; g.rotation.y = Math.atan2(-Math.sin(a) * rx * Math.sign(sp), Math.cos(a) * rz * Math.sign(sp)); }
      for (let i = 0; i < boatsAll.length; i++) { const b = boatsAll[i]; b.rotation.z = Math.sin(t * 1.1 + i) * 0.03; b.position.y = WATER_Y + Math.sin(t * 1.4 + i * 2) * 0.012 - (i >= boatsAll.length - 2 ? 0.03 : 0); }
    });
    boatsAll.forEach((b) => b.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; }));
  }

  // ---------------- el letrero de madera "LOS ROQUES" (arriba, en el centro), con palmeras y bandera
  const TILT = Math.atan2(18, 16.5);
  const SB = new THREE.Vector3(0, WATER_Y, Z0 - 0.9), SW = 4.4, SH = 1.35;
  const fitPts = [[0, SB.y + 0.45 + SH + 0.55, SB.z - 0.3]];             // la cámara deja ver el letrero completo
  {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 316; const g = cv.getContext("2d");
    const plank = (y, h, c) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, y, 1024, h); for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(40,20,8,${0.12 + hash(i, y) * 0.15})`; g.lineWidth = 1 + hash(i, 2) * 2; g.beginPath(); g.moveTo(0, y + hash(i, 3) * h); g.bezierCurveTo(300, y + hash(i, 4) * h, 700, y + hash(i, 5) * h, 1024, y + hash(i, 6) * h); g.stroke(); } };
    plank(0, 108, ["#9a6334", "#7a4a24"]); plank(104, 108, ["#8f5a2e", "#6e421f"]); plank(208, 108, ["#9a6334", "#764623"]);
    g.strokeStyle = "#4a2a12"; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 302);
    for (const [x, y] of [[40, 40], [984, 40], [40, 276], [984, 276]]) { g.fillStyle = "#3a2410"; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill(); }
    g.font = 'bold 150px "Archivo Black",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 16; g.strokeStyle = "#3a200c"; g.strokeText("LOS ROQUES", 512, 166);
    const tg = g.createLinearGradient(0, 90, 0, 240); tg.addColorStop(0, "#fff1b8"); tg.addColorStop(1, "#f2b532"); g.fillStyle = tg; g.fillText("LOS ROQUES", 512, 166);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const grp = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(SW, SH, 0.12), [L("#6e421f"), L("#6e421f"), L("#6e421f"), L("#6e421f"), new THREE.MeshLambertMaterial({ map: t }), L("#6e421f")]); board.position.y = 0.45 + SH / 2; grp.add(board);
    for (const dx of [-SW / 2 + 0.35, SW / 2 - 0.35]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5 + SH + 0.15, 6), L("#5a3519")); p.position.set(dx, (0.5 + SH) / 2, -0.08); grp.add(p); }
    // bandera de Venezuela arriba
    const fcv = document.createElement("canvas"); fcv.width = 96; fcv.height = 64; const fg = fcv.getContext("2d");
    [["#ffcc00", 0], ["#0038a8", 1], ["#cf142b", 2]].forEach(([c, i]) => { fg.fillStyle = c; fg.fillRect(0, i * 21.3, 96, 21.4); }); fg.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { const a = Math.PI * (0.15 + i * 0.1); fg.beginPath(); fg.arc(48 + Math.cos(a) * 16, 34 - Math.sin(a) * 9, 2.2, 0, Math.PI * 2); fg.fill(); }
    const ft = new THREE.CanvasTexture(fcv); ft.colorSpace = THREE.SRGBColorSpace;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 5), L("#d8d8d8")); pole.position.set(0, 0.45 + SH + 0.37, -0.05); grp.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.33, 6, 1), new THREE.MeshLambertMaterial({ map: ft, side: THREE.DoubleSide })); fl.position.set(0.26, 0.45 + SH + 0.58, -0.05); grp.add(fl);
    grp.position.copy(SB); grp.rotation.x = -TILT * 0.35; k.add(grp);
    grp.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; });
    const fp = fl.geometry.attributes.position, fx0 = Float32Array.from(fp.array);
    k.anim((tt) => { for (let i = 0; i < fp.count; i++) { const x = fx0[i * 3]; fp.setZ(i, Math.sin(x * 9 - tt * 5) * 0.03 * (x + 0.25)); } fp.needsUpdate = true; });
    // islote y palmeras del letrero
    k.palms([[-SW / 2 - 0.4, WATER_Y, SB.z + 0.1, 0.55], [SW / 2 + 0.4, WATER_Y, SB.z + 0.1, 0.55], [-SW / 2 - 0.9, WATER_Y, SB.z - 0.3, 0.45], [SW / 2 + 0.9, WATER_Y, SB.z - 0.3, 0.45]]);
    const sandI = k.mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), L("#f3e4c0")); sandI.scale.set(SW / 2 + 1.4, 1, 0.75); sandI.position.set(0, WATER_Y + 0.01, SB.z);
  }

  // ---------------- ambiente
  k.particles({ count: HI ? 140 : 60, box: [-28, 28, -0.1, 0.0, -22, 14], color: "#ffffff", size: 0.12, drift: [0.2, 0, 0], wobble: 0.1, twinkle: 1, opacity: 0.85 });
  k.birds([{ sp: "gaviota", n: 6, c: [2, -3], r: [12, 8], y: 4.2, speed: 0.3, seed: 2 }, { sp: "pelicano", n: 3, c: [-4, 2], r: [13, 8], y: 3.4, speed: 0.16 }]);
  return { sky: "linear-gradient(#5fc6e6, #9ee3ee 55%, #cdf3f4)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.55, faceRough: 0.5, tileDark: 0.72, glint: 0.18,
    cols: { T: "#c9a9f2", P: "#9cc3f2", B: "#f4d77c", R: "#8fdcd6", X: "#f39cc0", plus: "#f7e08c", minus: "#f6ae8c", pt: "#b8e39a", v: "#f6f2e6", start: "#ffffff", finish: "#ffd23d" } } };
}
