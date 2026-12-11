// ============================================================================
// MARACAIBO, RELÁMPAGO DEL CATATUMBO: el tablero y su entorno son la ilustración del tablero (public/fondos/maracaibofoto-piso.jpg y
// maracaibofoto-entorno.jpg), vista con la misma inclinación de la imagen. Las casillas (mapa Q) van por los caminos.
// Lo común (planos de la imagen, pasarelas, vegetación con tus modelos) está en fotobase.js.
// ============================================================================
import { fotoBase } from "./fotobase.js";

export default function maracaibofoto(k) {
  const { THREE, hash } = k;
  const b = fotoBase(k, {
    id: "maracaibofoto", far: "#132a46", fog: "#2a3a5a", sign: [-6.03,-23.51], lights: { sky: "#9fb0e8", ground: "#2a3040", hemi: 0.75, sun: "#d6deff", sunI: 1.25, dir: [-10, 20, 8] },
    walk: [[-8.5,3,-7.5,3],[-7.5,3,-6.5,3],[-6.5,3,-5.5,3],[-5.5,3,-4.5,3],[-4.5,3,-4.5,4],[-4.5,4,-4.5,5],[-4.5,5,-4.5,6],[-4.5,6,-4.5,7],[-4.5,7,-4.5,8],[-4.5,8,-5.5,8],[-5.5,8,-6.5,8],[-8.5,-5,-7.5,-5],[-7.5,-5,-7.5,-6],[-7.5,-6,-8.5,-6],[-10.5,-7,-10.5,-8],[-10.5,-8,-9.5,-8],[-7.5,-8,-6.5,-8],[-6.5,-8,-5.5,-8],[-5.5,-8,-4.5,-8],[-4.5,-8,-4.5,-7],[-4.5,-7,-4.5,-6],[-4.5,-6,-4.5,-5],[-4.5,-5,-4.5,-4],[-4.5,-4,-3.5,-4],[-3.5,-4,-2.5,-4],[-2.5,-4,-2.5,-3],[-2.5,-3,-1.5,-3],[-1.5,-3,-0.5,-3],[-0.5,-3,-0.5,-2],[-0.5,-2,-0.5,-1],[-0.5,-1,0.5,-1],[0.5,-1,0.5,0],[0.5,0,0.5,1],[0.5,1,0.5,2],[0.5,2,-0.5,2],[-0.5,2,-1.5,2],[-1.5,2,-1.5,3],[-1.5,3,-1.5,4],[-1.5,4,-1.5,5],[-1.5,5,-1.5,6],[-1.5,6,-0.5,6],[-0.5,6,0.5,6],[0.5,6,0.5,7],[0.5,7,1.5,7],[1.5,7,1.5,8],[1.5,8,2.5,8],[2.5,8,2.5,7],[2.5,7,2.5,6],[3.5,6,4.5,6],[4.5,6,4.5,7],[4.5,7,5.5,7],[5.5,7,6.5,7],[6.5,7,7.5,7],[7.5,7,7.5,6],[7.5,6,7.5,5],[7.5,5,6.5,5],[6.5,5,6.5,4],[6.5,4,6.5,3],[6.5,3,6.5,2],[6.5,2,6.5,1],[6.5,1,5.5,1],[5.5,1,4.5,1],[4.5,1,4.5,2],[4.5,2,3.5,2],[3.5,2,2.5,2],[2.5,2,2.5,1],[2.5,1,2.5,0],[2.5,0,2.5,-1],[2.5,-1,2.5,-2],[2.5,-2,2.5,-3],[2.5,-3,2.5,-4],[2.5,-4,3.5,-4],[3.5,-4,3.5,-5],[2.5,-8,1.5,-8],[1.5,-8,0.5,-8],[0.5,-8,-0.5,-8]], wcells: [[-7.5,3],[-6.5,3],[-5.5,3],[-4.5,3],[-4.5,4],[-4.5,5],[-4.5,6],[-4.5,7],[-4.5,8],[-5.5,8],[-7.5,-5],[-7.5,-6],[-10.5,-8],[-6.5,-8],[-5.5,-8],[-4.5,-8],[-4.5,-7],[-4.5,-5],[-4.5,-4],[-3.5,-4],[-2.5,-4],[-2.5,-3],[-0.5,-3],[-0.5,-2],[0.5,-1],[0.5,0],[0.5,2],[-1.5,2],[-1.5,4],[-1.5,6],[0.5,6],[0.5,7],[1.5,7],[1.5,8],[2.5,8],[2.5,7],[4.5,6],[4.5,7],[5.5,7],[6.5,7],[7.5,7],[7.5,6],[7.5,5],[6.5,5],[6.5,4],[6.5,2],[6.5,1],[5.5,1],[4.5,1],[4.5,2],[3.5,2],[2.5,2],[2.5,1],[2.5,0],[2.5,-1],[2.5,-3],[2.5,-4],[3.5,-4],[1.5,-8],[0.5,-8],[-0.5,-8]], fitPts: [[-6, 0, -19.5]], boats: [[5.05,9.68,1.27],[-3.62,1.6,4.18],[-0.4,8.68,0.08],[-7.15,-1.12,2.2],[-1.7,-8.88,0.29],[-7.47,1.1,3.64],[9.25,8.98,2.86],[0.55,-4.27,2.06],[-5.67,-3.55,0.18],[10.5,5.23,5.71]],
    veg: [{ slot: "palmera", pts: [[-11.75,9.56,0.54],[-10.44,8.82,0.55],[-6.51,5.97,0.55],[-7.62,-1.35,0.49],[9.81,4.6,0.5],[-9.57,8.82,0.55],[-11.54,-6.79,0.45],[-11.6,2.07,0.47],[-6.08,9.1,0.55],[-9.25,-6.86,0.47],[5.03,-9.1,0.48],[-7.53,-4.12,0.45],[-11.12,9.5,0.46],[-6.25,6.53,0.48],[-7.4,-2.11,0.49],[8.74,3.83,0.55],[11.61,2.22,0.45],[-7.1,9.23,0.37]], n: [24,16,8] }],
  });
  // ---------------- el puente sobre el lago, en 3D (tablero, pilas, torres con tirantes y faroles), con carros pasando en los dos sentidos
  {
    const BR = [[-21.71,-9.28],[-18.16,-9.54],[-12.59,-9.74],[-7.27,-9.93],[-5.23,-9.87],[-2.67,-9.93],[-0.13,-10.0],[2.93,-10.72],[6.02,-11.67]], PY = [[-5.23,-9.87],[-2.67,-9.93],[-0.13,-10.0]], DH = 0.75;                // eje del puente sobre el agua, torres
    const concrete = new THREE.MeshLambertMaterial({ color: "#9a9ca4" });
    // longitud acumulada para recorrer el puente
    const acc = [0]; for (let i = 1; i < BR.length; i++) acc.push(acc[i - 1] + Math.hypot(BR[i][0] - BR[i - 1][0], BR[i][1] - BR[i - 1][1]));
    const TOT = acc[acc.length - 1];
    const at = (s, off, out) => { s = Math.max(0, Math.min(TOT - 1e-4, s)); let i = 1; while (acc[i] < s) i++; const u = (s - acc[i - 1]) / (acc[i] - acc[i - 1]), [ax, az] = BR[i - 1], [bx, bz] = BR[i], L = acc[i] - acc[i - 1], nx = -(bz - az) / L, nz = (bx - ax) / L; out.x = ax + (bx - ax) * u + nx * off; out.z = az + (bz - az) * u + nz * off; out.a = Math.atan2(bx - ax, bz - az); return out; };
    const deck = [], piers = [], lamps = [];
    for (let i = 1; i < BR.length; i++) { const [ax, az] = BR[i - 1], [bx, bz] = BR[i], L = Math.hypot(bx - ax, bz - az); deck.push(new THREE.BoxGeometry(0.46, 0.09, L + 0.02).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, DH, (az + bz) / 2)); deck.push(new THREE.BoxGeometry(0.03, 0.06, L).translate(0.22, 0.05, 0).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, DH, (az + bz) / 2)); deck.push(new THREE.BoxGeometry(0.03, 0.06, L).translate(-0.22, 0.05, 0).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, DH, (az + bz) / 2)); }
    k.mesh(k.merge(deck), concrete, { shadow: true });
    const p = {};
    for (let s = 0.6; s < TOT - 0.3; s += 1.3) { at(s, 0, p); if (PY.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 0.6)) continue; piers.push([p.x, p.z, p.a]); }
    k.inst(new THREE.BoxGeometry(0.34, DH + 0.1, 0.12).translate(0, (DH + 0.1) / 2 - 0.08, 0), concrete, piers, (ob, [x, z, a]) => { ob.position.set(x, -0.03, z); ob.rotation.y = a + Math.PI / 2; }, { dens: false });
    for (let s = 0.3; s < TOT; s += 0.9) for (const off of [0.23, -0.23]) { at(s, off, p); lamps.push([p.x, p.z]); }
    k.inst(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffd98a", toneMapped: false }), lamps, (ob, [x, z]) => { ob.position.set(x, DH + 0.2, z); }, { dens: false });
    // torres en "A" con tirantes en abanico
    const cab = [];
    for (const [x, z] of PY) {
      let best = 0; for (let s = 0; s < TOT; s += 0.05) { at(s, 0, p); if (Math.hypot(p.x - x, p.z - z) < Math.hypot(at(best, 0, {}).x - x, at(best, 0, {}).z - z)) best = s; }
      at(best, 0, p); const a = p.a, cx = p.x, cz = p.z, H = 2.4, nx = Math.cos(a), nz = -Math.sin(a);
      for (const sd of [1, -1]) { const leg = k.mesh(new THREE.BoxGeometry(0.09, H + 0.1, 0.11), concrete, { shadow: true }); leg.position.set(cx + nx * sd * 0.2, H / 2 - 0.03, cz + nz * sd * 0.2); leg.rotation.set(0, a, 0); leg.rotateZ(-sd * 0.08); }
      const top = k.mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: "#ff5a3a", toneMapped: false })); top.position.set(cx, H + 0.08, cz);
      for (const d of [-1.1, -0.75, -0.4, 0.4, 0.75, 1.1]) { at(best + d, 0, p); cab.push(cx, H - 0.05, cz, p.x, DH + 0.04, p.z); }
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(cab, 3));
    k.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: "#e8e8ee", transparent: true, opacity: 0.8 })));
    // carros: dos carriles, unos van y otros vienen, con luces delanteras y traseras
    const N = b.ALTO ? 16 : b.HI ? 12 : 7, cars = Array.from({ length: N }, (_, i) => ({ dir: i % 2 ? 1 : -1, s0: hash(i, 3) * TOT, v: 0.55 + hash(i, 5) * 0.35 }));
    const body = k.inst(k.merge([new THREE.BoxGeometry(0.11, 0.06, 0.22).translate(0, 0.05, 0), new THREE.BoxGeometry(0.1, 0.05, 0.12).translate(0, 0.1, -0.01)]), new THREE.MeshLambertMaterial({ color: "#ffffff" }), cars, (ob, c, i) => { ob.position.set(0, -9, 0); return ["#d43a3a", "#f2f2f2", "#3a6ad4", "#f2c230", "#2a2a2a", "#3ab26a"][i % 6]; }, { dens: false });
    const lit = k.inst(new THREE.BoxGeometry(0.1, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), [...cars, ...cars], (ob, c, i) => { ob.position.set(0, -9, 0); return i < N ? "#fff6c8" : "#ff3020"; }, { dens: false });
    const ob = new THREE.Object3D(), q = {};
    k.anim((t) => {
      for (let i = 0; i < N; i++) {
        const c = cars[i], s = ((c.s0 + t * c.v * c.dir) % TOT + TOT) % TOT; at(s, c.dir > 0 ? -0.1 : 0.1, q);
        const ry = q.a + (c.dir > 0 ? 0 : Math.PI);
        ob.position.set(q.x, DH + 0.04, q.z); ob.rotation.set(0, ry, 0); ob.updateMatrix(); body.setMatrixAt(i, ob.matrix);
        for (const [j, dz] of [[i, 0.115], [i + N, -0.115]]) { ob.position.set(q.x + Math.sin(ry) * dz, DH + 0.09, q.z + Math.cos(ry) * dz); ob.updateMatrix(); lit.setMatrixAt(j, ob.matrix); }
      }
      body.instanceMatrix.needsUpdate = true; lit.instanceMatrix.needsUpdate = true;
    });
  }
  // ---------------- relámpagos del Catatumbo: rayos que caen al fondo, donde están los de la imagen, y el cielo destella
  {
    const SPOTS = [[-9.4, -20.5, 4.2], [3.1, -21.5, 5.2], [8.4, -21, 4.4]];   // x, z, alto
    const boltGeo = (seed, H) => {
      const g = [], pts = [[0, H]]; let x = 0;
      for (let y = H; y > 0; ) { y -= 0.25 + hash(seed, y * 7) * 0.35; x += (hash(seed, y * 13) - 0.5) * 0.7; pts.push([x, Math.max(0, y)]); }
      const seg = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w; g.push(a[0] + nx, a[1] + ny, 0, a[0] - nx, a[1] - ny, 0, b[0] + nx, b[1] + ny, 0, a[0] - nx, a[1] - ny, 0, b[0] - nx, b[1] - ny, 0, b[0] + nx, b[1] + ny, 0); };
      for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], 0.05);
      for (let k2 = 0; k2 < 3; k2++) { const i0 = 2 + Math.floor(hash(seed, k2 + 40) * (pts.length - 4)); let a = pts[i0]; const dir = hash(seed, k2 + 50) > 0.5 ? 1 : -1; for (let j = 0; j < 4; j++) { const b2 = [a[0] + dir * (0.15 + hash(seed, j + k2 * 9) * 0.3), a[1] - 0.3 - hash(seed, j + k2 * 5) * 0.3]; seg(a, b2, 0.025); a = b2; } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(g, 3)); return geo;
    };
    const bolts = SPOTS.map(([x, z, H], i) => {
      const m = new THREE.MeshBasicMaterial({ color: "#e9e2ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const glow = new THREE.MeshBasicMaterial({ color: "#8a6cff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const geos = [0, 1, 2].map((v) => boltGeo(i * 10 + v, H));
      const me = k.mesh(geos[0], m), mg = k.mesh(geos[0], glow); me.position.set(x, 0, z); mg.position.set(x, 0, z); mg.scale.set(2.6, 1, 1); me.renderOrder = mg.renderOrder = 5;
      return { me, mg, m, glow, geos, next: 1 + i * 2.3, t0: -9 };
    });
    const sky = k.mesh(new THREE.PlaneGeometry(90, 26), new THREE.MeshBasicMaterial({ color: "#a596ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    sky.position.set(0, 9, -32); sky.renderOrder = -10;
    let last = 0;
    k.anim((t) => {
      let flash = 0;
      for (const [i, B] of bolts.entries()) {
        if (t >= B.next) { B.t0 = t; B.next = t + 2.5 + hash(i, Math.floor(t)) * 5; const g = B.geos[Math.floor(hash(i, t * 3) * 3)]; B.me.geometry = g; B.mg.geometry = g; }
        const d = t - B.t0, f = d < 0 || d > 0.55 ? 0 : (d < 0.08 ? 1 : d < 0.14 ? 0.25 : d < 0.22 ? 0.9 : Math.max(0, 1 - (d - 0.22) / 0.33) * 0.7);
        B.m.opacity = f; B.glow.opacity = f * 0.35; flash = Math.max(flash, f);
      }
      sky.material.opacity = flash * 0.22; last = t;
    });
  }

  return { sky: "linear-gradient(#141c30, #2a3456 55%, #4a4a6e)", hfn: b.hfn, fitPts: b.fitPts, look: b.look };
}
