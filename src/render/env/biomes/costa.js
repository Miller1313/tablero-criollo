// Costa caribeña: playa de cocoteros, mar con olas al norte y al este, cerros de la cordillera, faro, peñeros, fragatas
export default function costa(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#ffe2c0", ground: "#6a5a3a", hemi: 0.58, sun: "#ffd9a8", sunI: 1.8, dir: [14, 14, 6] });
  k.fog("#f7cfa0", 46, 110);
  const sea = (x, z) => z < -9.8 || x > 12.6;
  const hfn = (x, z) => {
    const e = k.edge(x, z); let y = k.hills(x, z, 0.5);
    if (e > 0) { if (sea(x, z) && !(x < -10 && z < -9.8 && z > -18)) y = -0.04 - e * 0.5 - Math.max(0, e - 1.2) * 0.5; else y += Math.pow(Math.max(0, e - 1), 1.2) * 0.7 + fbm(x * 0.2, z * 0.2) * Math.min(1, e / 3) * 2; }
    return Math.max(y, -3);
  };
  const sand = C("#f2dcae"), grass = C("#9fc65a"), hill = C("#4f8a3a"), rock = C("#8a7a6a");
  k.terrain(hfn, (c, x, y, z, ny) => { const e = k.edge(x, z); if (y < -0.2) c.copy(C("#d9c08a")); else if (e > 0 && y < 0.25) c.copy(sand); else if (e > 1.5) { c.copy(hill).lerp(C("#3a7a30"), fbm(x * 0.4, z * 0.4)); if (ny < 0.6) c.lerp(rock, 0.5); } else c.copy(grass).lerp(sand, k.distPath(x, z) < 0.7 ? 0.3 : 0.1); }, { gain: 0.74 });
  k.water({ y: -0.3, color: "#2a9fd0", opacity: 0.85, amp: 0.09, shine: 80 });
  // espuma de las olas en la orilla
  k.particles({ count: 220, box: [-30, 30, -0.25, -0.1, -12.2, -10.4], color: "#ffffff", size: 0.16, drift: [0.4, 0, 0.15], wobble: 0.25, twinkle: 0.8, opacity: 0.85 });
  k.particles({ count: 120, box: [12.8, 15, -0.25, -0.1, -12, 12], color: "#ffffff", size: 0.16, drift: [0.1, 0, 0.4], wobble: 0.25, twinkle: 0.8, opacity: 0.85 });
  // cocotales tupidos y uvas de playa
  const fl = k.freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], 0.8).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.3]).filter(k.notReserved);
  const shore = [...k.ring(70, 13.4, 16, 1.13, 0.94, 2, (x, z) => (Math.abs(x) < 13 && Math.abs(z) < 10)).filter(([x, z]) => hfn(x, z) > -0.1)];
  k.palms([...fl.filter((_, i) => i % 2 === 0), ...shore.map(([x, z], i) => [x, hfn(x, z), z, 0.7 + hash(i, 4) * 0.4])]);
  k.bushes(fl.filter((_, i) => i % 2 === 1), ["#4f9a3a", "#3f8a33"], 0.3);
  k.farTrees(k.ring(150, 16, 32, 1.2, 0.9, 19).filter(([x, z]) => !sea(x, z)).map(([x, z], i) => [x, hfn(x, z), z, 1.1 + hash(i, 6) * 0.8]), ["#2f7a34", "#3a8a3a", "#4a9a3a"], "#4a2e18", 1);
  k.lighthouse(-13.5, hfn(-13.5, -13), -13, 1.2);
  k.rocks([[-12.8, -0.2, -12.4, 2.2], [-14.6, -0.25, -12, 1.8], [14.2, -0.25, -10.8, 1.6]], "#7a6a5a", 0.5);
  k.boats([[6, -0.28, -13.2, 0.9, 0.2], [-4, -0.28, -14.6, 0.85, 1.2], [15, -0.28, 2, 0.9, 1.6], [16.5, -0.28, -5, 0.8, 2.2]]);
  k.sunDisc("#ffe9a8", [8, 7, -46], 5.5);
  k.clouds({ count: 6, y: 10, color: "#ffe4cc", spread: 44, speed: 0.4, scale: 1.4 });
  k.birds([{ sp: "fragata", n: 3, c: [0, -8], r: [16, 9], y: 6, speed: 0.1, seed: 1 }, { sp: "gaviota", n: 4, c: [6, -6], r: [12, 7], y: 3.6, speed: 0.3, seed: 3 }, { sp: "pelicano", n: 3, c: [-2, -11], r: [14, 4], y: 1.6, speed: 0.16, seed: 6 }]);
  return { sky: "linear-gradient(#2f6fb8, #f0a35a 70%, #ffd9a0)", hfn };
}
