// Amazonas: selva densa, ceibas gigantes con lianas, río oscuro, neblina, luciérnagas, tucanes y guacamayas
export default function amazonas(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#cfe8d0", ground: "#2a4a22", hemi: 0.6, sun: "#fff0c8", sunI: 1.7, dir: [-10, 20, 8] });
  k.fog("#a9c9b0", 40, 95);
  const hfn = (x, z) => { const e = k.edge(x, z); let y = k.hills(x, z, 0.7); if (e > 0) y += fbm(x * 0.2, z * 0.2) * Math.min(1, e / 3) * 1.4 - Math.min(e, 2) * 0.15; return y; };
  const fA = C("#3f7a2e"), fB = C("#2a5a22"), mud = C("#5a4a2e");
  k.terrain(hfn, (c, x, y, z) => { c.copy(fA).lerp(fB, fbm(x * 0.5, z * 0.5)); if (k.distPath(x, z) < 0.6) c.lerp(mud, 0.25); }, { gain: 0.9 });
  // río de aguas oscuras rodeando el claro
  const pts = [[-34, -16], [-20, -13], [-13.6, -10.8], [-4, -12.4], [6, -11], [14.2, -12.6], [20, -10], [34, -14]];
  k.river(pts, { width: 2.2, y: -0.05, color: "#5a4a2e", speed: 0.18 });
  // muro de selva (cerca con detalle, lejos simple) y ceibas
  const near = k.ring(170, 13.8, 20, 1.15, 0.92, 8).map(([x, z], i) => [x, hfn(x, z), z, 1.1 + hash(i, 1) * 0.9]);
  k.roundTrees(near, ["#1f6a2c", "#2c7e35", "#3a8f3a", "#256e30"], "#4a3420", 1.3);
  k.farTrees(k.ring(240, 20, 40, 1.2, 0.9, 13).map(([x, z], i) => [x, hfn(x, z), z, 1.6 + hash(i, 4) * 1.2]), ["#1a5a28", "#22682e", "#2a7633"], "#3a2a18", 1.4);
  k.ceibas([[-15.5, hfn(-15.5, 4), 4, 1.1], [15.5, hfn(15.5, -4), -4, 1.2], [-6, hfn(-6, -15.5), -15.5, 1.3], [9, hfn(9, -16), -16, 1.1], [17, hfn(17, 7), 7, 1]]);
  const fl = k.freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], 0.8).map(([x, z]) => [x, hfn(x, z), z, 0.55 + hash(x, z) * 0.3]).filter(k.notReserved);
  k.roundTrees(fl.filter((_, i) => i % 3 !== 2), ["#1f6a2c", "#2c7e35", "#3a8f3a", "#256e30", "#ff6fa8"], "#4a3420", 0.8);
  k.bushes(k.freeSpots(0.75, [-12.5, 12.5, -9.5, 9.5], 0.55).map(([x, z]) => [x, hfn(x, z), z, 0.7 + hash(z, x) * 0.5]).filter(k.notReserved), ["#2f7a2f", "#3f8f3a", "#1f6a2c"], 0.3);
  k.flowers(fl.filter((_, i) => i % 3 === 2), ["#ff5f8f", "#ff8a3d", "#ffd23d"]);
  // neblina entre los árboles y luciérnagas
  k.particles({ count: 80, box: [-26, 26, 0.3, 3.5, -22, 10], color: "#eef6ee", size: 2.2, drift: [0.25, 0.02, 0], wobble: 0.6, opacity: 0.14 });
  k.particles({ count: 160, box: [-16, 16, 0.2, 2.4, -12, 11], color: "#d8ff7a", size: 0.07, drift: [0, 0.05, 0], wobble: 0.6, twinkle: 1, opacity: 0.95 });
  k.clouds({ count: 5, y: 9, spread: 40, speed: 0.3, scale: 1.4, opacity: 0.9 });
  k.birds([{ sp: "tucan", n: 4, c: [0, -3], r: [13, 9], y: 3.6, speed: 0.24, seed: 2 }, { sp: "guacamayaAzul", n: 4, c: [3, -8], r: [12, 6], y: 4.6, speed: 0.22, pairs: true, seed: 4 }, { sp: "guacamaya", n: 2, c: [-4, 0], r: [10, 8], y: 3, speed: 0.27, pairs: true, seed: 8 }]);
  return { sky: "linear-gradient(#5f9a8a, #a8d0b8 55%, #e6f0d8)", hfn };
}
