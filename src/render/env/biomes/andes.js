// Andes venezolanos: páramo con frailejones, montañas nevadas, neblina, casitas andinas, cóndores
export default function andes(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#dfe8f0", ground: "#5a6a4a", hemi: 0.6, sun: "#fff4e0", sunI: 1.6, dir: [-14, 16, 6] });
  k.fog("#e3eaee", 42, 100);
  const hfn = (x, z) => { const e = k.edge(x, z); let y = k.hills(x, z, 0.8); if (e > 0) y += Math.pow(e, 1.25) * (z < 0 ? 0.9 : 0.35) + fbm(x * 0.25, z * 0.25) * Math.min(1, e / 3) * 2.2; return y; };
  const pa = C("#7f9f5a"), pb = C("#5f7f45"), rock = C("#8a8478"), snow = C("#f2f4f6");
  k.terrain(hfn, (c, x, y, z, ny) => { if (y > 6.5) c.copy(snow); else if (ny < 0.7) c.copy(rock).lerp(pb, 0.25); else c.copy(pa).lerp(pb, fbm(x * 0.7, z * 0.7)); if (y > 4.5 && y <= 6.5) c.lerp(rock, 0.5); }, { gain: 0.84 });
  k.mountains([[-26, -26, 9, 16], [-8, -32, 10, 19], [12, -30, 9, 17], [30, -22, 8, 14], [-34, -8, 7, 11], [34, -6, 7, 12]], { color: "#7d8578", snow: "#f6f8fa" });
  // laguna de páramo
  const lake = new k.THREE.Mesh(new k.THREE.CircleGeometry(3.2, 24), new k.THREE.MeshPhongMaterial({ color: "#5a8fb0", shininess: 80, transparent: true, opacity: 0.9 })); lake.rotation.x = -Math.PI / 2; lake.position.set(-17, hfn(-17, -12) + 0.3, -12); lake.scale.set(1.4, 1, 0.8); k.add(lake);
  const fl = k.freeSpots(1.0, [-12.5, 12.5, -9.5, 9.5], 0.75).map(([x, z]) => [x, hfn(x, z), z, 0.6 + hash(x, z) * 0.4]).filter(k.notReserved);
  k.frailejones([...fl.filter((_, i) => i % 2 === 0), ...k.ring(90, 14, 22, 1.15, 0.9, 5).map(([x, z], i) => [x, hfn(x, z), z, 0.8 + hash(i, 2) * 0.5])]);
  k.pines(k.ring(50, 16, 28, 1.2, 0.9, 9).map(([x, z], i) => [x, hfn(x, z), z, 1 + hash(i, 4) * 0.6]), "#2f5a3a");
  k.rocks(fl.filter((_, i) => i % 5 === 1), "#8f8a80", 0.24);
  k.flowers(fl.filter((_, i) => i % 4 === 3), ["#ffd23d", "#ffffff", "#c9a0ff"]);
  // casitas andinas (blancas, techo de tejas, puertas azules) y capilla
  const hs = [[-16, -11], [-14.5, -13.6], [15.5, -11.5], [17, -13], [-18.5, 6], [18.5, 5.5]].map(([x, z], i) => [x, hfn(x, z), z, 1, i * 0.7, "#f6f2ea"]);
  k.houses(hs, { roof: "#a8462e", door: "#2f6fd8" });
  k.church(-12.5, hfn(-12.5, -14), -14, 0.8, 0.4, { wall: "#f6f2ea", roof: "#a8462e", accent: "#ffffff" });
  // neblina que pasa y nubes bajas
  k.particles({ count: 70, box: [-28, 28, 0.5, 5, -24, 10], color: "#ffffff", size: 2.4, drift: [0.5, 0, 0.1], wobble: 0.5, opacity: 0.16 });
  k.clouds({ count: 8, y: 6, spread: 40, speed: 0.3, scale: 1.6, opacity: 0.9 });
  k.birds([{ sp: "condor", n: 3, c: [0, -6], r: [14, 9], y: 7, speed: 0.08, seed: 2 }]);
  return { sky: "linear-gradient(#7fa8cc, #cfdde6 60%, #eef2f2)", hfn };
}
