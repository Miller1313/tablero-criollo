// Canaima y el Salto Ángel: el tablero sobre la cima de un tepuy (diseño aprobado)
export default function canaima(k) {
  const { hash, fbm, sm, C } = k;
  k.lights({ sky: "#ffc1e3", ground: "#3a6a3a", hemi: 0.62, sun: "#ffd2a8", sunI: 2.0, dir: [-12, 18, 10] });
  k.fog("#ffb38a", 34, 80);
  const hfn = (x, z) => {
    const e = k.edge(x, z);
    let y = k.hills(x, z, 0.9);
    if (e > 0) y -= Math.min(7, e * 6) - fbm(x * 0.4, z * 0.4) * Math.min(1, e) * 1.2;
    return y;
  };
  const cA = C("#8e3e2a"), cB = C("#1f5a2c"), cG = C("#5bb23f");
  k.terrain(hfn, (c, x, y, z, ny) => {
    if (ny < 0.55) c.set("#c86a4a").lerp(cA, (Math.sin(y * 9) + 1) * 0.25);
    else if (y < -4) c.set("#2a6e34").lerp(cB, fbm(x, z));
    else c.set("#7fcf4a").lerp(cG, fbm(x * 0.6, z * 0.6) * 0.8);
  });
  // selva baja alrededor del tepuy (lejos: geometría simple)
  k.farTrees(k.ring(230, 16, 36, 1.2, 0.9, 3).map(([x, z], i) => [x, hfn(x, z), z, 1.2 + hash(i, 9) * 1.4]), ["#1f7a34", "#2c8e3a", "#3aa046", "#d94c8a"], "#4a2e18", 1);
  k.water({ y: -6.6, color: "#33b5c9", amp: 0.08 });
  // tepuyes, Salto Ángel y otras caídas de agua con su neblina
  const t1 = k.tepui(-21, -14, 5, 12); k.tepui(19, -16, 6, 10); k.tepui(-26, 6, 4, 8); const t4 = k.tepui(28, 4, 5, 9);
  k.waterfall(-19.5, -9.4, t1, -6.6, 1.1, -0.3);
  k.waterfall(24.5, 7.2, t4, -6.6, 0.6, 0.5);
  k.particles({ count: 90, box: [-22, -17, -6.4, -1, -11, -7.5], color: "#ffffff", size: 0.5, drift: [0.15, 0.35, 0.05], wobble: 0.5, opacity: 0.35 });
  k.sunDisc("#fff1b8", [6, 6, -45]);
  k.clouds({ count: 7, y: 8, color: "#ffd6e8", spread: 42, speed: 0.35, scale: 1.4 });
  // palmeras, árboles en flor y cocos en los huecos del tablero
  const fl = k.freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], 0.8).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.3]).filter(k.notReserved);
  k.palms(fl.filter((_, i) => i % 3 === 0));
  k.roundTrees(fl.filter((_, i) => i % 3 === 1).slice(0, 40), ["#ff6fa8", "#ffb347", "#3fae3a", "#2c8e33"], "#5a3518", 0.7);
  k.inst(new k.THREE.SphereGeometry(0.13, 8, 6), k.lam("#6b3e1f"), fl.filter((_, i) => i % 5 === 2), (o, [x, y, z]) => { o.position.set(x + 0.3, y + 0.12, z + 0.2); });
  // hojas que caen
  k.particles({ count: 60, box: [-14, 14, 0.2, 5, -10, 10], color: "#7fcf4a", size: 0.1, drift: [0.25, -0.35, 0.1], wobble: 0.6, opacity: 0.8 });
  k.birds([{ sp: "guacamaya", n: 6, c: [0, -2], r: [13, 9], y: 3.6, speed: 0.22, pairs: true }, { sp: "guacamayaAzul", n: 2, c: [3, -6], r: [10, 6], y: 4.6, speed: 0.25, pairs: true, seed: 3 }, { sp: "loro", n: 3, c: [-5, 2], r: [8, 6], y: 2.8, speed: 0.35, seed: 5 }]);
  return { sky: "linear-gradient(#5a2a8a, #e0558f 45%, #ffb36a 75%, #ffe2a0)", hfn };
}
