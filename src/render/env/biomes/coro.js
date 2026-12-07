// Coro colonial: plaza empedrada, casas coloniales de colores con techos de teja, catedral, cardones, turpiales
export default function coro(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#fff0d8", ground: "#b89a6a", hemi: 0.55, sun: "#fff2dc", sunI: 1.7, dir: [12, 20, 8] });
  k.fog("#f2e2c4", 46, 110);
  const hfn = (x, z) => { const e = k.edge(x, z); let y = -0.04; if (e > 0) y += (z < 0 ? Math.pow(Math.abs(Math.sin(x * 0.3 + fbm(x * 0.1, z * 0.1) * 3)), 1.6) * Math.min(1, (e - 8) / 6) * 2.2 : 0) * (e > 8 ? 1 : 0); return y; };
  // empedrado (adoquines) en la plaza y calles de tierra alrededor
  const stoneA = C("#c9b08a"), stoneB = C("#a88f6a"), dirt = C("#d9b884"), sand = C("#f0d49a");
  k.terrain(hfn, (c, x, y, z) => { const e = k.edge(x, z); if (e > 8) { c.copy(sand).lerp(C("#d8a860"), fbm(x * 0.3, z * 0.3) * 0.6); return; } const bx = Math.floor(x * 2.2 + (Math.floor(z * 3) % 2) * 0.5), bz = Math.floor(z * 3); c.copy(stoneA).lerp(stoneB, hash(bx, bz) * 0.6); if (e > 0.5) c.lerp(dirt, 0.6); }, { gain: 0.72 });
  // casas coloniales alrededor de la plaza (colores reales de la zona colonial)
  const walls = ["#f2c14e", "#7fb8e0", "#f28a8a", "#f6f0e0", "#9fd08a", "#e6a06a", "#c9a0e0"];
  const ringH = k.ring(40, 14.2, 19, 1.12, 0.9, 3).map(([x, z], i) => [x, hfn(x, z), z, 1.1 + hash(i, 1) * 0.3, Math.atan2(-x, -z), walls[i % walls.length]]);
  const inner = k.freeSpots(1.6, [-11, 11, -8, 8], 1.4).filter(k.notReserved2).slice(0, 10).map(([x, z], i) => [x, hfn(x, z), z, 0.8, (i % 4) * Math.PI / 2, walls[(i + 3) % walls.length]]);
  k.houses([...ringH, ...inner], { roof: "#b5482e", door: "#6b3e1f" });
  k.church(-16.5, hfn(-16.5, -12), -12, 1.3, 0.6, { wall: "#f6f0e0", roof: "#a8462e", accent: "#f2c14e" });
  const fl = k.freeSpots(1.05, [-12.5, 12.5, -9.5, 9.5], 0.9).map(([x, z]) => [x, hfn(x, z), z, 0.55 + hash(x, z) * 0.25]).filter(k.notReserved);
  k.cacti([...fl.filter((_, i) => i % 3 === 0), ...k.ring(40, 20, 30, 1.2, 0.9, 11).map(([x, z], i) => [x, hfn(x, z), z, 0.8 + hash(i, 2) * 0.4])]);
  k.roundTrees(fl.filter((_, i) => i % 3 === 1).slice(0, 18), ["#7d9a4a", "#8aa85a"], "#6b5236", 0.65, { detail: 0, wind: 0.03 });
  k.bushes(fl.filter((_, i) => i % 3 === 2), ["#b5482e", "#e85d9c", "#ffffff"], 0.18);
  k.particles({ count: 120, box: [-26, 26, 0.05, 1.2, -16, 12], color: "#e8cf9a", size: 0.06, drift: [2, 0.05, 0.4], wobble: 0.25, opacity: 0.5 });
  k.clouds({ count: 4, y: 11, spread: 44, speed: 0.4, scale: 1.1 });
  k.sunDisc("#fff7d6", [-16, 16, -44], 4.5);
  k.birds([{ sp: "turpial", n: 5, c: [0, -2], r: [10, 7], y: 2.6, speed: 0.4, seed: 1 }, { sp: "zamuro", n: 2, c: [4, -8], r: [14, 8], y: 6.5, speed: 0.1, seed: 3 }]);
  return { sky: "linear-gradient(#4f9be0, #b9e0f5 55%, #f7e6c0)", hfn };
}
