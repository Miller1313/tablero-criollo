// Morrocoy: cayos de manglar, aguas verde-turquesa poco profundas, flamencos, peñeros
export default function morrocoy(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#c9f2ff", ground: "#d9c08a", hemi: 0.56, sun: "#fff4dc", sunI: 1.65, dir: [-10, 18, 12] });
  k.fog("#c6ecf0", 46, 110);
  const cays = [[-19, -12, 3.6], [-24, 5, 2.8], [21, -12, 3.2], [24, 6, 2.6], [2, -21, 3.4], [-9, -22, 2.4], [13, -22, 2.2]];
  const hfn = (x, z) => {
    const e = k.edge(x, z); let y = k.hills(x, z, 0.3);
    if (e > 0) y = -0.04 - e * 0.45 - Math.max(0, e - 2) * 0.25;
    for (const [cx, cz, r] of cays) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.25) y = Math.max(y, 0.1 - d * d * 0.8 + fbm(x, z) * 0.08); }
    return Math.max(y, -2.2);
  };
  const sand = C("#e2d2a6"), mud = C("#b8a678"), green = C("#9ccf74"), sea = C("#b9e0c9");
  k.terrain(hfn, (c, x, y, z) => { if (y < -0.35) c.copy(sea).lerp(mud, 0.3); else if (y < -0.15) c.copy(mud); else c.copy(sand).lerp(green, k.distPath(x, z) > 1.3 ? 0.55 : 0.1); }, { gain: 0.66 });
  k.water({ y: -0.28, color: "#35c9b6", opacity: 0.75, amp: 0.035, shine: 70 });
  // manglares en los cayos y bordeando la isla
  const edgeM = k.ring(120, 13.2, 15.5, 1.13, 0.93, 4).map(([x, z], i) => [x, Math.max(-0.35, hfn(x, z)), z, 0.8 + hash(i, 3) * 0.5]);
  const cayM = cays.flatMap(([cx, cz, r], j) => [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05 + j, x = cx + Math.cos(a) * r * 0.7, z = cz + Math.sin(a) * r * 0.7; return [x, hfn(x, z), z, 0.9 + hash(i, j) * 0.4]; }));
  k.mangroves([...edgeM, ...cayM]);
  const fl = k.freeSpots(1.15, [-12.5, 12.5, -9.5, 9.5], 1).map(([x, z]) => [x, hfn(x, z), z, 0.5 + hash(x, z) * 0.25]).filter(k.notReserved);
  k.palms(fl.filter((_, i) => i % 3 === 0));
  k.bushes(fl.filter((_, i) => i % 3 === 1), ["#4f9a3a", "#6fb04a"], 0.28);
  k.houses([[-19, hfn(-19, -12), -12.3, 1, 0.5, "#ffb3c4"], [21, hfn(21, -12), -11.6, 0.9, -0.4, "#9fe0ff"]], { roof: "#d9583a", door: "#2f8a5a" });
  k.boats([[15, -0.27, 3, 0.9, 0.3], [-14.5, -0.27, -4, 0.85, 1.8], [8, -0.27, -14, 0.9, -0.6], [-6, -0.27, -14.6, 0.8, 0.9], [16, -0.27, -8, 0.8, 2.4]]);
  k.particles({ count: 120, box: [-30, 30, -0.22, -0.12, -26, 14], color: "#ffffff", size: 0.1, drift: [0.15, 0, 0.05], wobble: 0.1, twinkle: 1, opacity: 0.85 });
  k.clouds({ count: 6, y: 10, spread: 44, speed: 0.45, scale: 1.3 });
  k.sunDisc("#fffbe0", [14, 13, -46], 4);
  k.birds([{ sp: "flamenco", n: 6, c: [0, -10], r: [16, 7], y: 2.8, speed: 0.17, seed: 2 }, { sp: "pelicano", n: 2, c: [6, -2], r: [12, 9], y: 4.2, speed: 0.15, seed: 7 }, { sp: "garza", n: 2, c: [-6, -4], r: [10, 7], y: 3.6, speed: 0.2, seed: 5 }]);
  return { sky: "linear-gradient(#3f9fe8, #a8e4ff 60%, #fff2d9)", hfn };
}
