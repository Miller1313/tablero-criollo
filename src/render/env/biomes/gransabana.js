// Gran Sabana: llanura dorada, tepuyes azulados con cascadas, morichales, quebrada de jaspe, churuatas, garzas
export default function gransabana(k) {
  const { hash, fbm, C } = k;
  k.lights({ sky: "#d9ecff", ground: "#8a7a3a", hemi: 0.58, sun: "#fff0d0", sunI: 1.75, dir: [-12, 18, 12] });
  k.fog("#cfe2f0", 46, 115);
  const hfn = (x, z) => { const e = k.edge(x, z); let y = k.hills(x, z, 0.5); if (e > 0) y += fbm(x * 0.12, z * 0.12) * Math.min(1, e / 4) * 1.6 - 0.2; return y; };
  const gA = C("#b89a3a"), gB = C("#94a23a"), gC = C("#6f8a2e");
  k.terrain(hfn, (c, x, y, z) => { c.copy(gA).lerp(gB, fbm(x * 0.35, z * 0.35)); if (fbm(x * 0.9 + 4, z * 0.9) > 0.62) c.lerp(gC, 0.5); }, { gain: 0.82 });
  const tw = "#7d6a8a", tt = "#4f8a4a";
  const r1 = k.tepui(-22, -26, 7, 11, -1, { wall: tw, top: tt }), r2 = k.tepui(-6, -34, 8, 13, -1, { wall: "#8a7894", top: tt }); k.tepui(14, -30, 6, 10, -1, { wall: tw, top: tt }); k.tepui(30, -20, 5, 8, -1, { wall: "#8a7894", top: tt });
  k.waterfall(-19, -19.6, r1, -0.2, 0.7, 0.3); k.waterfall(-3, -26.6, r2, -0.2, 0.9, 0);
  // quebrada de jaspe (lecho rojo) bordeada de morichales
  const pts = [[-30, 13], [-18, 11.4], [-12.8, 6], [-14.2, -2], [-13.4, -10.6], [-6, -11.8], [6, -11.2], [14, -12], [22, -10], [34, -12]];
  k.river(pts, { width: 1.4, y: -0.02, color: "#e07848", speed: 0.3 });
  k.moriches(pts.slice(1, -1).flatMap(([x, z], i) => [[x + 1.4, hfn(x + 1.4, z + 0.6), z + 0.6, 0.85 + hash(i, 1) * 0.3], [x - 1.2, hfn(x - 1.2, z - 0.8), z - 0.8, 0.8 + hash(i, 2) * 0.3]]).filter(([x, , z]) => k.distPath(x, z) > 0.9));
  const fl = k.freeSpots(1.0, [-12.5, 12.5, -9.5, 9.5], 0.75).map(([x, z]) => [x, hfn(x, z), z, 0.8 + hash(x, z) * 0.4]).filter(k.notReserved);
  k.grassTufts([...fl, ...k.ring(160, 14, 26, 1.15, 0.9, 6).map(([x, z], i) => [x, hfn(x, z), z, 1 + hash(i, 1) * 0.6])], "#d9c46a");
  k.bushes(fl.filter((_, i) => i % 6 === 2), ["#6f8a3a", "#5a7a2e"], 0.26);
  k.churuatas([[16, hfn(16, 6), 6, 1], [18, hfn(18, 4.6), 4.6, 0.8], [-17.5, hfn(-17.5, 4), 4, 0.9]]);
  k.particles({ count: 120, box: [-26, 26, 0.3, 3, -18, 12], color: "#fff6c8", size: 0.06, drift: [0.3, 0.05, 0.1], wobble: 0.5, twinkle: 0.6, opacity: 0.6 });
  k.clouds({ count: 8, y: 11, spread: 46, speed: 0.45, scale: 1.8 });
  k.birds([{ sp: "garza", n: 4, c: [-4, -6], r: [14, 8], y: 3.2, speed: 0.18, seed: 1 }, { sp: "loro", n: 4, c: [6, 0], r: [9, 7], y: 2.6, speed: 0.33, pairs: true, seed: 6 }]);
  return { sky: "linear-gradient(#3f7fd0, #9fd0f0 60%, #f2e8c8)", hfn };
}
