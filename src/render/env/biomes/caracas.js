// Caracas y el Ávila: el Waraira Repano con el Hotel Humboldt, teleférico, torres de Parque Central, chaguaramos, guacamayas
export default function caracas(k) {
  const { THREE, hash, fbm, C } = k;
  k.lights({ sky: "#d9efff", ground: "#5a6a4a", hemi: 0.6, sun: "#fff2dc", sunI: 1.8, dir: [-12, 18, 12] });
  k.fog("#cfe4f0", 46, 110);
  // el Ávila: gran montaña verde al norte
  const avila = (x, z) => { if (z > -9.6) return 0; const dz = (-z - 9.6); return Math.min(1, dz / 6) * (7.5 + fbm(x * 0.12, z * 0.1) * 5 - Math.pow(x / 34, 2) * 6); };
  const hfn = (x, z) => { const e = k.edge(x, z); let y = k.hills(x, z, 0.5); if (e > 0) y += Math.max(0, avila(x, z)) + (z > 0 ? -Math.min(e, 2) * 0.1 : 0); return y; };
  const park = C("#8fc65a"), forest = C("#3f7f3a"), dark = C("#2f6a30"), rock = C("#7a7a6a");
  k.terrain(hfn, (c, x, y, z, ny) => { if (y > 1) { c.copy(forest).lerp(dark, fbm(x * 0.4, z * 0.4)); if (ny < 0.6) c.lerp(rock, 0.35); } else c.copy(park).lerp(C("#a8d070"), fbm(x * 0.6, z * 0.6) * 0.5); }, { gain: 0.84 });
  // Hotel Humboldt en la cima
  const hx = 4, hz = -22, hy = hfn(hx, hz);
  const hum = k.mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 16), k.lam("#e8e4dc"), { shadow: true }); hum.position.set(hx, hy + 1.7, hz);
  const win = k.mesh(new THREE.CylinderGeometry(0.92, 0.92, 2.6, 16, 6, true), new THREE.MeshLambertMaterial({ color: "#4a6a8a", wireframe: true })); win.position.set(hx, hy + 1.8, hz);
  // teleférico: cable desde el valle hasta la cima y cabinas que suben y bajan
  const a = new THREE.Vector3(-16, hfn(-16, -10.5) + 1.2, -10.5), b = new THREE.Vector3(hx - 1.5, hy + 0.6, hz + 0.6);
  const cable = new THREE.LineCurve3(a, b);
  k.mesh(new THREE.TubeGeometry(cable, 2, 0.025, 4), k.lam("#333333"));
  for (const p of [a, b]) { const t = k.mesh(new THREE.BoxGeometry(0.6, 1.2, 0.6), k.lam("#d8d2c4"), { shadow: true }); t.position.copy(p).add(new THREE.Vector3(0, -0.6, 0)); }
  const cabins = k.inst(new THREE.BoxGeometry(0.34, 0.3, 0.3), k.lam("#e8394a"), [0, 1, 2, 3], (o) => {}, { dens: false });
  const tmp = new THREE.Object3D();
  k.anim((t) => { for (let i = 0; i < 4; i++) { const u = ((t * 0.03 + i / 4) % 1), p = cable.getPoint(u); tmp.position.set(p.x, p.y - 0.25, p.z); tmp.updateMatrix(); cabins.setMatrixAt(i, tmp.matrix); } cabins.instanceMatrix.needsUpdate = true; });
  // ciudad: edificios con ventanas (una textura compartida) y las torres de Parque Central
  const wtex = k.tex(64, 128, (g, w, h) => { g.fillStyle = "#e8e4dc"; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 14) { g.fillStyle = hash(x, y) > 0.3 ? "#4a6a8a" : "#ffe9a0"; g.fillRect(x, y, 8, 7); } });
  const bmat = new THREE.MeshLambertMaterial({ map: wtex });
  const blocks = k.ring(46, 15, 24, 1.15, 0.9, 12, (x, z) => (Math.abs(x) < 14.5 && Math.abs(z) < 11) || z < -11).map(([x, z], i) => [x, hfn(x, z), z, 0.8 + hash(i, 2) * 0.6, 1 + hash(i, 3) * 3.2, ["#e8e4dc", "#f2d9b8", "#d9e4ec", "#f4c8a8"][i % 4]]);
  k.inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), bmat, blocks, (o, [x, y, z, s, h, c]) => { o.position.set(x, y, z); o.scale.set(s, h, s * 0.8); o.rotation.y = hash(x, z) * 0.5; return c; }, { shadow: true });
  for (const dx of [-0.9, 0.9]) { const tw = k.mesh(new THREE.BoxGeometry(1.1, 7.5, 1.1).translate(0, 3.75, 0), bmat, { shadow: true }); tw.position.set(19 + dx, hfn(19, -6), -6); }
  // chaguaramos y árboles del parque
  const fl = k.freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], 0.85).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.25]).filter(k.notReserved);
  k.chaguaramos(fl.filter((_, i) => i % 3 === 0));
  k.roundTrees(fl.filter((_, i) => i % 3 === 1).slice(0, 30), ["#3f9e3a", "#57b043", "#e85d9c", "#f2a33a"], "#6b4426", 0.7);
  k.flowers(fl.filter((_, i) => i % 3 === 2), ["#ff5f8f", "#ffd23d", "#ffffff"]);
  k.farTrees(k.ring(120, 13, 30, 1.2, 0.9, 17, (x, z) => (Math.abs(x) < 14 && Math.abs(z) < 11) || z > -10).map(([x, z], i) => [x, hfn(x, z), z, 1.1 + hash(i, 5) * 0.8]), ["#2f7a34", "#3a8a3a", "#245f2c"], "#4a2e18", 1);
  // nubes que se enganchan en el Ávila
  k.clouds({ count: 7, y: 9, spread: 36, speed: 0.35, scale: 1.6 });
  k.particles({ count: 50, box: [-30, 30, 6, 10, -26, -14], color: "#ffffff", size: 3, drift: [0.4, 0, 0], wobble: 0.6, opacity: 0.16 });
  k.birds([{ sp: "guacamaya", n: 6, c: [0, -4], r: [14, 9], y: 3.8, speed: 0.22, pairs: true, seed: 1 }, { sp: "guacamayaAzul", n: 2, c: [-3, -1], r: [11, 8], y: 3, speed: 0.25, pairs: true, seed: 5 }, { sp: "loro", n: 3, c: [5, 2], r: [8, 6], y: 2.4, speed: 0.35, seed: 9 }]);
  return { sky: "linear-gradient(#3f8fe0, #9fd4f5 60%, #f2f0e0)", hfn };
}
