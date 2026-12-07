// Médanos de Coro: dunas que se pierden en el horizonte, cardones, cují, arena que vuela, zamuros
export default function medanos(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#fff0d0", ground: "#c99a5a", hemi: 0.5, sun: "#fff0d6", sunI: 1.55, dir: [12, 20, 6] });
  k.fog("#f3d9a8", 44, 110);
  const dune = (x, z) => { const r = Math.abs(Math.sin(x * 0.32 + z * 0.12 + fbm(x * 0.1, z * 0.1) * 3)); return Math.pow(r, 1.6) * 1.8 + fbm(x * 0.3, z * 0.3) * 0.6; };
  const hfn = (x, z) => { const e = k.edge(x, z); let y = k.hills(x, z, 0.5); if (e > 0) y += dune(x, z) * Math.min(1, e / 4) * (1 + Math.min(e, 14) * 0.18) - Math.min(e, 2) * 0.2; return y; };
  const lit = C("#e9c180"), shade = C("#b97c40"), crest = C("#f4d9a0");
  k.terrain(hfn, (c, x, y, z, ny) => { c.copy(shade).lerp(lit, Math.min(1, Math.max(0, (ny - 0.6) * 2.5 + (x > 0 ? 0.1 : 0)))); if (y > 2.4) c.lerp(crest, 0.4); c.lerp(C("#e8c486"), (Math.sin(x * 6 + z * 2) + 1) * 0.04); }, { gain: 0.7 });
  const fl = k.freeSpots(1.1, [-12.5, 12.5, -9.5, 9.5], 0.95).map(([x, z]) => [x, hfn(x, z), z, 0.55 + hash(x, z) * 0.3]).filter(k.notReserved);
  k.cacti([...fl.filter((_, i) => i % 3 === 0), ...k.ring(60, 15, 30, 1.2, 0.9, 7).map(([x, z], i) => [x, hfn(x, z), z, 0.7 + hash(i, 3) * 0.4])]);
  // cují: árbol bajo de copa plana
  k.roundTrees(fl.filter((_, i) => i % 3 === 1).slice(0, 26), ["#8a9a5a", "#7d8a4a"], "#6b5236", 0.6, { detail: 0, wind: 0.03 });
  k.bushes(fl.filter((_, i) => i % 3 === 2), ["#a8a060", "#8f8a4a"], 0.2);
  k.rocks(fl.filter((_, i) => i % 7 === 4), "#c4a27a", 0.2);
  // arena que vuela con el viento (rasante) y calima
  k.particles({ count: 420, box: [-26, 26, 0.05, 1.6, -16, 12], color: "#f0d49a", size: 0.07, drift: [3.2, 0.05, 0.6], wobble: 0.25, opacity: 0.65 });
  k.particles({ count: 40, box: [-30, 30, 1, 6, -28, 6], color: "#fff3dc", size: 1.6, drift: [0.6, 0, 0], wobble: 0.4, opacity: 0.12 });
  k.sunDisc("#fff7d6", [18, 16, -44], 4.5);
  k.clouds({ count: 3, y: 12, spread: 44, speed: 0.4, scale: 1, opacity: 0.85 });
  k.birds([{ sp: "zamuro", n: 4, c: [0, -4], r: [12, 9], y: 6, speed: 0.12, seed: 1 }, { sp: "turpial", n: 3, c: [4, 2], r: [7, 5], y: 2.2, speed: 0.45, seed: 4 }]);
  return { sky: "linear-gradient(#5fa8e8, #bfe3f5 50%, #f6e3b8)", hfn };
}
