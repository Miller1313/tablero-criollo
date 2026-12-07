// ============================================================================
// Aves 3D de Cocotazo: cuerpo con volumen, cabeza, pico, ojos, alas articuladas
// (hombro + punta), cola y patas. El aleteo se calcula en la GPU (shader) y el
// vuelo con trayectorias suaves: una sola llamada de dibujo por especie.
// Unos ~300 triángulos por ave.
// ============================================================================
import * as THREE from "three";
import { merge } from "./kit.js";

// Especies (colores reales aproximados, tamaño, envergadura, forma de ala, cola, pico, ritmo de aleteo)
export const SPECIES = {
  guacamaya: { body: "#d8282e", belly: "#d8282e", head: "#e53a35", wing: ["#d8282e", "#ffd23d", "#2f6fd8"], tail: ["#d8282e", "#2f6fd8"], beak: "#efe6d2", tip: "round", tailLen: 1.25, beakLen: 0.28, beakR: 0.12, hook: true, size: 0.42, span: 2.4, flap: 7, amp: 0.65, glide: 0.2, face: "#ffffff" },
  guacamayaAzul: { body: "#2f7fd8", belly: "#ffcf2e", head: "#2fa04a", wing: ["#2f7fd8", "#2f7fd8", "#1a3f8a"], tail: ["#2f7fd8", "#1a3f8a"], beak: "#222222", tip: "round", tailLen: 1.2, beakLen: 0.26, beakR: 0.11, hook: true, size: 0.42, span: 2.4, flap: 7, amp: 0.65, glide: 0.2, face: "#ffffff" },
  tucan: { body: "#141414", belly: "#ffe14d", head: "#141414", wing: ["#141414", "#141414", "#0a0a0a"], tail: ["#141414", "#c8282e"], beak: "#ff8a1a", beakTip: "#141414", tip: "round", tailLen: 0.6, beakLen: 0.7, beakR: 0.16, size: 0.36, span: 1.9, flap: 9, amp: 0.7, glide: 0.35 },
  pelicano: { body: "#9a8f84", belly: "#d9d2c7", head: "#f4f0e6", wing: ["#8a7f74", "#6e655c", "#3a342e"], tail: ["#8a7f74", "#6e655c"], beak: "#d9a441", tip: "finger", tailLen: 0.4, beakLen: 0.95, beakR: 0.1, pouch: true, size: 0.55, span: 3.6, flap: 3.2, amp: 0.45, glide: 0.75 },
  flamenco: { body: "#ff8fa8", belly: "#ffb3c4", head: "#ff8fa8", wing: ["#ff7a98", "#ff5f86", "#141414"], tail: ["#ff8fa8", "#ff7a98"], beak: "#ffd9e0", beakTip: "#141414", tip: "pointed", tailLen: 0.35, beakLen: 0.32, beakR: 0.07, bent: true, neck: 0.75, legs: "#ff6f8e", legLen: 1.3, size: 0.42, span: 3.0, flap: 4.5, amp: 0.5, glide: 0.25 },
  condor: { body: "#1a1a1a", belly: "#1a1a1a", head: "#c98b6a", collar: "#f4f4f4", wing: ["#1a1a1a", "#d9d9d9", "#111111"], tail: ["#1a1a1a", "#111111"], beak: "#d9c9a8", tip: "finger", tailLen: 0.45, beakLen: 0.2, beakR: 0.08, hook: true, size: 0.75, span: 4.6, flap: 1.6, amp: 0.25, glide: 0.92 },
  garza: { body: "#f7f7f4", belly: "#ffffff", head: "#ffffff", wing: ["#f7f7f4", "#f0f0ea", "#e8e8e0"], tail: ["#f7f7f4", "#f0f0ea"], beak: "#ffcf2e", tip: "round", tailLen: 0.35, beakLen: 0.55, beakR: 0.05, neck: 0.25, legs: "#2a2a2a", legLen: 1.1, size: 0.42, span: 3.0, flap: 3.6, amp: 0.55, glide: 0.35 },
  gaviota: { body: "#ffffff", belly: "#ffffff", head: "#ffffff", wing: ["#b9c2cc", "#b9c2cc", "#1a1a1a"], tail: ["#ffffff", "#e6e6e6"], beak: "#ffcf2e", tip: "pointed", tailLen: 0.4, beakLen: 0.24, beakR: 0.06, size: 0.32, span: 2.6, flap: 5, amp: 0.55, glide: 0.55 },
  turpial: { body: "#ff9a1a", belly: "#ffae2e", head: "#141414", wing: ["#141414", "#ffffff", "#141414"], tail: ["#141414", "#141414"], beak: "#9aa3ad", tip: "round", tailLen: 0.6, beakLen: 0.22, beakR: 0.06, size: 0.24, span: 1.7, flap: 13, amp: 0.8, glide: 0.1 },
  zamuro: { body: "#2a2622", belly: "#2a2622", head: "#5a4a44", wing: ["#2a2622", "#3a342e", "#1a1714"], tail: ["#2a2622", "#1a1714"], beak: "#d9c9a8", tip: "finger", tailLen: 0.35, beakLen: 0.18, beakR: 0.07, hook: true, size: 0.5, span: 3.6, flap: 2.2, amp: 0.3, glide: 0.88 },
  loro: { body: "#3fae3a", belly: "#7fd85a", head: "#ffd23d", wing: ["#3fae3a", "#2f8f30", "#2f6fd8"], tail: ["#3fae3a", "#2f8f30"], beak: "#efe6d2", tip: "round", tailLen: 0.5, beakLen: 0.2, beakR: 0.1, hook: true, size: 0.3, span: 1.9, flap: 10, amp: 0.7, glide: 0.1 },
  fragata: { body: "#111111", belly: "#111111", head: "#111111", throat: "#d8282e", wing: ["#151515", "#111111", "#0a0a0a"], tail: ["#111111", "#0a0a0a"], beak: "#8a8a8a", tip: "pointed", tailLen: 0.85, fork: true, beakLen: 0.36, beakR: 0.05, hook: true, size: 0.45, span: 4.0, flap: 2.8, amp: 0.35, glide: 0.85 },
};

// ---------- geometría de un ave (local: +z adelante, +y arriba, alas en x) ----------
function painted(g, color) { const n = g.attributes.position.count, c = new THREE.Color(color), arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } g.setAttribute("color", new THREE.BufferAttribute(arr, 3)); g.setAttribute("aWing", new THREE.BufferAttribute(new Float32Array(n), 1)); return g; }
const ready = (g) => { if (g.index) { const x = g.toNonIndexed(); g.dispose(); g = x; } if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
function part(g, color) { return painted(ready(g), color); }

function wingGeo(sp, side) {
  // planta del ala: borde de ataque y de fuga a lo largo de la envergadura (u: 0 hombro → 1 punta)
  const S = sp.span / 2, sh = 0.18, N = 6, pos = [], col = [], wing = [], cA = new THREE.Color(sp.wing[0]), cB = new THREE.Color(sp.wing[1]), cT = new THREE.Color(sp.wing[2]), c = new THREE.Color();
  const lead = (u) => 0.22 - u * 0.12 + (sp.tip === "pointed" ? -u * u * 0.12 : 0), trail = (u) => -0.38 + u * (sp.tip === "pointed" ? 0.36 : 0.22);
  const colAt = (u) => { if (u < 0.55) c.copy(cA).lerp(cB, u / 0.55); else c.copy(cB).lerp(cT, (u - 0.55) / 0.45); return c; };
  const P = (u, z) => [side * (sh + (S - sh) * u), 0.02 * Math.sin(u * Math.PI), z];
  const tri = (a, ua, b, ub, d, ud) => { for (const [p, u] of [[a, ua], [b, ub], [d, ud]]) { pos.push(...p); const k = colAt(u); col.push(k.r, k.g, k.b); wing.push(side * Math.max(0.001, u)); } };
  const end = sp.tip === "finger" ? 0.78 : 1;
  for (let i = 0; i < N; i++) {
    const u0 = (i / N) * end, u1 = ((i + 1) / N) * end;
    const a = P(u0, lead(u0)), b = P(u0, trail(u0)), d = P(u1, lead(u1)), e = P(u1, trail(u1));
    if (side > 0) { tri(a, u0, d, u1, b, u0); tri(b, u0, d, u1, e, u1); } else { tri(a, u0, b, u0, d, u1); tri(b, u0, e, u1, d, u1); }
  }
  if (sp.tip === "finger") {
    // plumas primarias separadas ("dedos") de cóndores, zamuros y pelícanos
    for (let f = 0; f < 5; f++) {
      const z0 = lead(end) - (f / 4) * (lead(end) - trail(end)), w = (lead(end) - trail(end)) / 9;
      const a = P(end, z0 + w), b = P(end, z0 - w), tipP = P(1, z0 - 0.06 * f);
      if (side > 0) tri(a, end, tipP, 1, b, end); else tri(a, end, b, end, tipP, 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("aWing", new THREE.Float32BufferAttribute(wing, 1));
  g.computeVertexNormals(); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

export function birdGeometry(sp) {
  const parts = [];
  // cuerpo: elipsoide con pecho más claro
  const body = ready(new THREE.SphereGeometry(1, 10, 7)); body.scale(0.26, 0.24, 0.62);
  { const n = body.attributes.position.count, arr = new Float32Array(n * 3), top = new THREE.Color(sp.body), bel = new THREE.Color(sp.belly), c = new THREE.Color(); for (let i = 0; i < n; i++) { const y = body.attributes.position.getY(i); c.copy(top).lerp(bel, Math.max(0, Math.min(1, 0.5 - y * 3))); arr.set([c.r, c.g, c.b], i * 3); } body.setAttribute("color", new THREE.BufferAttribute(arr, 3)); body.setAttribute("aWing", new THREE.BufferAttribute(new Float32Array(n), 1)); }
  parts.push(body);
  // cuello (flamencos y garzas) y cabeza
  const neck = sp.neck || 0, hz = 0.62 + neck * 0.9, hy = 0.12 + neck * 0.12;
  if (neck) { const ng = new THREE.CylinderGeometry(0.06, 0.08, neck + 0.2, 6); ng.rotateX(Math.PI / 2 - 0.15); ng.translate(0, hy * 0.6, 0.5 + neck * 0.45); parts.push(part(ng, sp.body)); }
  if (sp.collar) { const cg = new THREE.TorusGeometry(0.17, 0.06, 5, 10); cg.translate(0, 0.08, 0.52); parts.push(part(cg, sp.collar)); }
  const head = new THREE.SphereGeometry(0.17, 8, 6); head.translate(0, hy, hz); parts.push(part(head, sp.head));
  if (sp.face) { for (const s of [1, -1]) { const f = new THREE.CircleGeometry(0.07, 8); f.rotateY(s * Math.PI / 2); f.translate(s * 0.168, hy + 0.01, hz + 0.05); parts.push(part(f, sp.face)); } }
  if (sp.throat) { const t = new THREE.SphereGeometry(0.1, 6, 4); t.scale(0.8, 1, 1.3); t.translate(0, hy - 0.14, hz - 0.05); parts.push(part(t, sp.throat)); }
  // ojos
  for (const s of [1, -1]) { const e = new THREE.SphereGeometry(0.035, 6, 4); e.translate(s * 0.15, hy + 0.04, hz + 0.07); parts.push(part(e, "#0c0c0c")); }
  // pico (curvo en loros/cóndores, doblado en flamencos, con bolsa en pelícanos)
  const bl = sp.beakLen, br = sp.beakR;
  const beak = new THREE.ConeGeometry(br, bl, 7); beak.rotateX(Math.PI / 2); beak.translate(0, 0, bl / 2);
  if (sp.hook) beak.rotateX(0.35); if (sp.bent) beak.rotateX(0.6);
  beak.translate(0, hy - 0.03, hz + 0.13); parts.push(part(beak, sp.beak));
  if (sp.beakTip) { const tp = new THREE.ConeGeometry(br * 0.45, bl * 0.25, 6); tp.rotateX(Math.PI / 2); tp.translate(0, 0, bl * 0.875); if (sp.bent) tp.rotateX(0.6); tp.translate(0, hy - 0.03, hz + 0.13); parts.push(part(tp, sp.beakTip)); }
  if (sp.pouch) { const pc = new THREE.SphereGeometry(0.1, 6, 4); pc.scale(0.7, 0.8, 3.2); pc.translate(0, hy - 0.1, hz + 0.13 + bl * 0.45); parts.push(part(pc, "#e3b45a")); }
  // cola (abanico) o tijera (fragatas)
  const tl = sp.tailLen;
  if (sp.fork) { for (const s of [1, -1]) { const f = new THREE.ConeGeometry(0.05, tl, 3); f.rotateX(-Math.PI / 2); f.scale(1, 0.25, 1); f.rotateY(s * 0.25); f.translate(s * 0.1, 0.02, -0.55 - tl / 2); parts.push(part(f, sp.tail[1])); } }
  else { const tg = new THREE.BufferGeometry(), long = tl > 0.8, w0 = long ? 0.13 : 0.08, w = long ? 0.03 : 0.2;
    // cola larga y afilada (guacamayas) o en abanico (las demás)
    tg.setAttribute("position", new THREE.Float32BufferAttribute([-w0, 0.04, -0.45, -w, 0.02, -0.5 - tl, w, 0.02, -0.5 - tl, -w0, 0.04, -0.45, w, 0.02, -0.5 - tl, w0, 0.04, -0.45], 3)); tg.computeVertexNormals(); tg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(12), 2));
    const cc = [new THREE.Color(sp.tail[0]), new THREE.Color(sp.tail[1]), new THREE.Color(sp.tail[1])], arr = []; for (let k = 0; k < 6; k++) { const c = cc[[0, 1, 1, 0, 1, 0][k]]; arr.push(c.r, c.g, c.b); } tg.setAttribute("color", new THREE.Float32BufferAttribute(arr, 3)); tg.setAttribute("aWing", new THREE.BufferAttribute(new Float32Array(6), 1)); parts.push(tg); }
  // patas recogidas hacia atrás (largas en flamencos y garzas)
  const ll = sp.legLen || 0.3;
  for (const s of [1, -1]) { const lg = new THREE.CylinderGeometry(0.018, 0.018, ll, 4); lg.rotateX(Math.PI / 2 - 0.15); lg.translate(s * 0.07, -0.16, -0.3 - ll / 2); parts.push(part(lg, sp.legs || "#555048")); }
  // alas articuladas
  parts.push(wingGeo(sp, 1), wingGeo(sp, -1));
  return merge(parts);
}

// material con aleteo en la GPU: el ala gira en el hombro y la punta gira más (segunda articulación)
function birdMaterial(uTime) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = "uniform float uTime;\nattribute float aWing;\nattribute vec3 aFl;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      if (abs(aWing) > 0.0) {
        float side = sign(aWing), u = abs(aWing);
        float flap = sin(uTime * aFl.x + aFl.y) * aFl.z;
        // la punta gira más que el hombro: el ala se curva como un ala real
        float a = flap * side * (1.0 + 0.75 * smoothstep(0.4, 1.0, u));
        vec2 p = transformed.xy - vec2(side * 0.18, 0.0);
        p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
        transformed.xy = p + vec2(side * 0.18, 0.0);
      }`);
  };
  m.customProgramCacheKey = () => "birdflap";
  return m;
}

// ---------- bandadas: trayectorias suaves alrededor del tablero ----------
// flocks: [{ sp: "guacamaya", n: 4, c: [x, z], r: [rx, rz], y: 4, speed: 0.25, pairs: true }]
export function addBirds(scene, uTime, anims, flocks, Q, disposables) {
  const total = flocks.reduce((a, f) => a + f.n, 0);
  if (!total || Q.birds <= 0) return;
  const keep = Math.max(1, Math.round(total * Q.birds));
  let used = 0;
  for (const f of flocks) {
    const sp = SPECIES[f.sp]; if (!sp) continue;
    const n = Math.min(f.n, Math.max(0, keep - used)); if (!n) continue; used += n;
    const geo = birdGeometry(sp), mat = birdMaterial(uTime);
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false;
    const fl = new Float32Array(n * 3), birds = [];
    for (let i = 0; i < n; i++) {
      const lead = f.pairs ? Math.floor(i / 2) : i, mate = f.pairs && i % 2;
      const ph = lead * 2.1 + (f.seed || 0), dir = (lead % 2 ? -1 : 1) * (f.dir || 1);
      birds.push({ ph, dir, off: mate ? 0.7 : 0, dy: mate ? 0.25 : 0, rx: f.r[0] * (0.8 + (lead % 3) * 0.12), rz: f.r[1] * (0.8 + (lead % 2) * 0.2), y: f.y + (lead % 3) * 0.6, sp: (f.speed || 0.25) * (0.85 + (lead % 4) * 0.08), s: sp.size * (f.scale || 1) * (0.9 + (i % 3) * 0.08) });
      fl[i * 3] = sp.flap * (0.9 + (i % 3) * 0.1); fl[i * 3 + 1] = i * 1.7; fl[i * 3 + 2] = sp.amp;
    }
    const aFl = new THREE.InstancedBufferAttribute(fl, 3); aFl.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aFl", aFl);
    scene.add(m); disposables.push(geo, mat);
    const o = new THREE.Object3D(), tgt = new THREE.Vector3();
    const pos = (b, t, out) => { const th = t * b.sp * b.dir + b.ph - b.off * 0.12 * b.dir; return out.set(f.c[0] + Math.cos(th) * b.rx, b.y + b.dy + Math.sin(t * 0.5 + b.ph) * 0.45, f.c[1] + Math.sin(th) * b.rz); };
    anims.push((t) => {
      for (let i = 0; i < n; i++) {
        const b = birds[i];
        pos(b, t, o.position); pos(b, t + 0.15, tgt);
        o.lookAt(tgt); o.rotateZ(-0.35 * b.dir);                       // se inclina al girar
        const climb = tgt.y - o.position.y; o.rotateX(-climb * 1.5);
        o.scale.setScalar(b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        // planea a ratos (cóndores y pelícanos casi siempre), aletea al subir
        const g = Math.pow(Math.max(0, Math.sin(t * 0.35 + b.ph)), 3) * sp.glide + (sp.glide > 0.8 ? 0.6 : 0);
        fl[i * 3 + 2] = sp.amp * Math.max(0.12, 1 - Math.min(1, g)) * (climb > 0.01 ? 1.25 : 1);
      }
      m.instanceMatrix.needsUpdate = true; aFl.needsUpdate = true;
    });
  }
}
