// ============================================================================
// Partículas 3D reutilizables (pooling): llamas, chispas eléctricas, vapor, polvo,
// estrellitas de dolor y fuegos artificiales. Cada tipo es UN InstancedMesh con un
// número fijo de piezas (una llamada de dibujo por tipo) que se reciclan; nada se crea
// ni se destruye mientras se juega. En calidad baja se emite menos (factor fx).
// ============================================================================
export function createParticles(THREE, scene, anims, disposables, fxLevel) {
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();
  function pool(geo, mat, n) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, C.set("#ffffff")); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    for (let i = 0; i < n; i++) { M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); }
    scene.add(m); disposables.push(geo, mat);
    const parts = Array.from({ length: n }, () => ({ on: false }));
    let next = 0;
    return {
      m, parts,
      emit(o) { const p = parts[next]; next = (next + 1) % n; Object.assign(p, { on: true, age: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, spin: 0, rot: 0, s0: 0.1, s1: 0, life: 0.6, c0: "#ffffff", c1: null }, o); return p; },
    };
  }
  const flameMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false });
  const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const puffMat = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.8, depthWrite: false });
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.45 : 1; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const pools = {
    flame: pool(new THREE.ConeGeometry(0.5, 1.4, 6).translate(0, 0.5, 0), flameMat, 90),      // lengüitas de fuego
    spark: pool(new THREE.OctahedronGeometry(0.5, 0), glowMat, 110),                          // chispas / destellos luminosos
    puff: pool(new THREE.SphereGeometry(0.5, 8, 6), puffMat, 50),                             // vapor y polvo
    star: pool(new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: false }).center(), new THREE.MeshBasicMaterial({ toneMapped: false }), 24),
  };
  // rayos eléctricos: segmentos de línea que se regeneran al azar mientras hay energía
  const boltN = 24, boltPos = new Float32Array(boltN * 2 * 3);
  const boltGeo = new THREE.BufferGeometry(); boltGeo.setAttribute("position", new THREE.BufferAttribute(boltPos, 3));
  const bolt = new THREE.LineSegments(boltGeo, new THREE.LineBasicMaterial({ color: lin("#9ff6ff"), toneMapped: false, transparent: true, opacity: 0.9 }));
  bolt.frustumCulled = false; scene.add(bolt); disposables.push(boltGeo, bolt.material);
  let boltUntil = 0, boltAt = [0, 0, 0, 0.4];

  let last = 0;
  anims.push((t) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    for (const k in pools) {
      const { m, parts } = pools[k]; let dirtyC = false;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]; if (!p.on) continue;
        p.age += dt;
        const u = p.age / p.life;
        if (u >= 1) { p.on = false; M4.makeScale(0, 0, 0); m.setMatrixAt(i, M4); continue; }
        p.vy -= p.g * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
        const sc = p.s0 + (p.s1 - p.s0) * u;
        E.set(k === "star" ? 0 : p.rot * 0.5, p.rot, 0); Q.setFromEuler(E); P.set(p.x, p.y, p.z); S.set(sc, k === "flame" ? sc * (1 - u * 0.3) : sc, sc);
        M4.compose(P, Q, S); m.setMatrixAt(i, M4);
        if (p.c1) { C.set(p.c0).lerp(C2.set(p.c1), u).convertSRGBToLinear(); m.setColorAt(i, C); dirtyC = true; }
      }
      m.instanceMatrix.needsUpdate = true; if (dirtyC) m.instanceColor.needsUpdate = true;
    }
    // rayos
    if (t < boltUntil) {
      const [bx, by, bz, r] = boltAt;
      for (let i = 0; i < boltN; i++) {
        const a = Math.random() * Math.PI * 2, h = Math.random() * r * 1.6, l = r * 0.25;
        const x0 = bx + Math.cos(a) * r * 0.55, y0 = by + h, z0 = bz + Math.sin(a) * r * 0.55;
        boltPos.set([x0, y0, z0, x0 + (Math.random() - 0.5) * l, y0 + (Math.random() - 0.5) * l, z0 + (Math.random() - 0.5) * l], i * 6);
      }
      boltGeo.attributes.position.needsUpdate = true; bolt.visible = Math.random() > 0.25;
    } else bolt.visible = false;
  });
  const emit = (k, o) => pools[k].emit(o);
  function tint(k, p, c) { const pl = pools[k]; const i = pl.parts.indexOf(p); pl.m.setColorAt(i, lin(c)); pl.m.instanceColor.needsUpdate = true; }
  const R = (a, b) => a + Math.random() * (b - a);
  const api = {
    // estela mientras la ficha se mueve
    trail(kind, x, y, z, s = 0.5) {
      const f = fxLevel(), n = f < 0.5 ? 1 : 2;
      if (kind === "fuego") for (let i = 0; i < n; i++) { const p = emit("flame", { x: x + R(-0.12, 0.12) * s * 2, y: y + R(0, 0.1), z: z + R(-0.12, 0.12) * s * 2, vy: R(0.5, 0.9), vx: R(-0.1, 0.1), vz: R(-0.1, 0.1), s0: R(0.07, 0.12) * s * 2, s1: 0.005, life: R(0.35, 0.55), spin: R(-4, 4), c0: "#fff2a0", c1: "#ff3a0a" }); tint("flame", p, "#ffd24a"); }
      else if (kind === "electrico") { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; const p = emit("spark", { x: x + Math.cos(a) * 0.25 * s * 2, y: y + R(0.05, 0.6) * s * 2, z: z + Math.sin(a) * 0.25 * s * 2, vx: R(-0.4, 0.4), vy: R(-0.2, 0.4), vz: R(-0.4, 0.4), s0: R(0.04, 0.07) * s * 2, s1: 0.002, life: R(0.2, 0.35), spin: 12 }); tint("spark", p, Math.random() > 0.3 ? "#9ff6ff" : "#ffffff"); } boltAt = [x, y, z, 0.32 * s * 2]; boltUntil = Math.max(boltUntil, (last || 0) + 0.12); }
    },
    // ¡qué dolor!: estrellitas que giran alrededor de la cabeza
    stars(x, y, z, s = 0.5) {
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const p = emit("star", { x: x + Math.cos(a) * 0.25, y: y + 0.08, z: z + Math.sin(a) * 0.25, vx: -Math.sin(a) * 0.9, vz: Math.cos(a) * 0.9, vy: 0.05, drag: 0.5, s0: 0.07 * s * 2, s1: 0.03, life: 1.1, spin: 6 }); tint("star", p, i % 2 ? "#ffe14a" : "#ffffff"); }
      for (let i = 0; i < 3; i++) { const p = emit("puff", { x: x + R(-0.15, 0.15), y: y - 0.05, z: z + R(-0.1, 0.1), vy: R(0.2, 0.4), s0: 0.05, s1: 0.12, life: 0.6 }); tint("puff", p, "#bfe6ff"); }   // gotitas de sudor
    },
    // ¡enfado!: vapor saliendo de la cabeza y un destello rojo de enojo
    anger(x, y, z, s = 0.5) {
      for (let i = 0; i < 6; i++) { const p = emit("puff", { x: x + (i % 2 ? 0.1 : -0.1), y: y - 0.02, z, vx: (i % 2 ? 0.25 : -0.25), vy: R(0.6, 0.9), drag: 1.2, s0: 0.05, s1: 0.16 * s * 2, life: R(0.6, 0.9) }); tint("puff", p, "#f4f4f4"); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; const p = emit("spark", { x: x + 0.18 + Math.cos(a) * 0.05, y: y + 0.12 + Math.sin(a) * 0.05, z: z + 0.05, vx: Math.cos(a) * 0.3, vy: Math.sin(a) * 0.3, s0: 0.06, s1: 0.0, life: 0.7 }); tint("spark", p, "#ff2a2a"); }
    },
    // polvo cuando cae un coco
    dust(x, y, z) { for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2; const p = emit("puff", { x, y: y + 0.03, z, vx: Math.cos(a) * 0.7, vz: Math.sin(a) * 0.7, vy: 0.25, drag: 3, s0: 0.05, s1: 0.13, life: 0.55 }); tint("puff", p, "#d9c4a0"); } },
    // fuegos artificiales: cohetes que suben con estela y estallan en partículas de colores
    fireworks(x, y, z, flash) {
      const f = fxLevel(), pal = [["#ffd24a", "#ff7a1a"], ["#7cf6ff", "#2f6fff"], ["#ff7ad8", "#ffffff"], ["#9dff7a", "#ffd24a"]];
      for (let k = 0; k < 3; k++) {
        const ox = x + R(-0.5, 0.5), oz = z + R(-0.3, 0.3), h = y + R(1.4, 2.0), delay = k * 0.35, [c0, c1] = pal[(k + Math.floor(Math.random() * 4)) % 4];
        setTimeout(() => {
          const t0 = performance.now(), up = () => {
            const u = (performance.now() - t0) / 700, py = y + (h - y) * Math.min(1, u);
            const p = emit("spark", { x: ox, y: py, z: oz, vy: -0.3, s0: 0.05, s1: 0, life: 0.35 }); tint("spark", p, "#ffe9b0");
            if (u < 1) requestAnimationFrame(up);
            else {
              flash && flash(ox, h, oz, c0);
              const n = Math.round(46 * Math.max(0.4, f));
              for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(R(-1, 1)), sp = R(1.2, 1.9); const q = emit("spark", { x: ox, y: h, z: oz, vx: Math.sin(ph) * Math.cos(th) * sp, vy: Math.cos(ph) * sp, vz: Math.sin(ph) * Math.sin(th) * sp, g: 1.6, drag: 1.4, s0: R(0.05, 0.08), s1: 0.005, life: R(0.9, 1.4), spin: 8 }); tint("spark", q, Math.random() > 0.5 ? c0 : c1); }
            }
          };
          up();
        }, delay * 1000);
      }
    },
  };
  return api;
}
