// Los Roques: isla de arena blanca, mar turquesa sobre fondo de arena, arrecifes, cayos, pelícanos
export default function roques(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#bfe9ff", ground: "#f3ead2", hemi: 0.55, sun: "#fff6e6", sunI: 1.6, dir: [-10, 20, 8] });
  k.fog("#bfe6f5", 46, 110);
  // cayos alrededor
  const cays = [[-20, -14, 3.2], [17, -17, 2.6], [-27, 3, 2.4], [26, -3, 3], [8, -24, 2.2], [-12, -24, 2]];
  const hfn = (x, z) => {
    const e = k.edge(x, z);
    let y = k.hills(x, z, 0.35);
    if (e > 0) y = -0.04 - e * 0.55 - Math.max(0, e - 1.5) * 0.6;
    for (const [cx, cz, r] of cays) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.3) y = Math.max(y, 0.15 - d * d * 0.9 + fbm(x, z) * 0.1); }
    return Math.max(y, -3);
  };
  const sand = C("#e8dcbc"), wet = C("#d6be8a"), deep = C("#cfe9e0"), grass = C("#bcd98a");
  k.terrain(hfn, (c, x, y, z) => { if (y < -0.4) c.copy(deep).lerp(wet, Math.max(0, 1 + y / 3) * 0.5); else if (y < -0.2) c.copy(wet); else c.copy(sand).lerp(grass, k.distPath(x, z) > 1.4 ? fbm(x * 0.5, z * 0.5) * 0.5 : 0); }, { gain: 0.64 });
  k.water({ y: -0.32, color: "#28d2d6", opacity: 0.72, amp: 0.05, shine: 90 });
  // arrecifes de colores bajo el agua clara
  k.reef(k.ring(70, 14, 24, 1.15, 0.95, 21).map(([x, z], i) => [x, hfn(x, z) + 0.05, z, 0.6 + hash(i, 1) * 0.9]));
  // palmeras, uvas de playa y posadas en los cayos y en la isla
  const isle = k.freeSpots(1.2, [-12.5, 12.5, -9.5, 9.5], 1.1).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.25]).filter(k.notReserved);
  const caySp = cays.flatMap(([cx, cz, r], j) => [0, 1, 2, 3].map((i) => { const a = i * 1.7 + j, x = cx + Math.cos(a) * r * 0.45, z = cz + Math.sin(a) * r * 0.45; return [x, hfn(x, z), z, 0.7 + hash(i, j) * 0.3]; }));
  k.palms([...isle.filter((_, i) => i % 3 === 0), ...caySp]);
  k.bushes(isle.filter((_, i) => i % 3 === 1), ["#5fa83a", "#7fbf4a"], 0.3);
  k.houses([[-20, hfn(-20, -14), -14.5, 1, 0.3, "#ff8fa8"], [-18.6, hfn(-18.6, -13.2), -13.2, 0.9, -0.2, "#7fd8ff"], [26, hfn(26, -3), -2.6, 1, 0.5, "#ffd23d"], [-27, hfn(-27, 3), 3.4, 0.9, 0.1, "#9bf59a"]], { roof: "#e05a3a", door: "#2f6fd8" });
  k.lighthouse(17, hfn(17, -17), -17, 1.1);
  k.boats([[14.5, -0.3, 5, 0.9, 0.6], [-15.5, -0.3, 6.5, 0.8, -0.4], [6, -0.3, -13.5, 0.9, 1.4], [-6, -0.3, 12.5, 0.8, 0.2]]);
  // destellos del sol sobre el agua
  k.particles({ count: 160, box: [-30, 30, -0.25, -0.15, -26, 14], color: "#ffffff", size: 0.12, drift: [0.2, 0, 0], wobble: 0.1, twinkle: 1, opacity: 0.9 });
  k.clouds({ count: 6, y: 10, spread: 44, speed: 0.5, scale: 1.3 });
  k.sunDisc("#fffbe0", [-14, 14, -46], 4);
  k.birds([{ sp: "pelicano", n: 4, c: [0, -6], r: [15, 9], y: 3.4, speed: 0.16 }, { sp: "gaviota", n: 5, c: [4, -2], r: [11, 8], y: 4.6, speed: 0.3, seed: 2 }]);
  return { sky: "linear-gradient(#2f8fe0, #7fd0ff 55%, #d9f4ff)", hfn };
}
