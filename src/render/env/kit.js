// ============================================================================
// Kit de ambientación 3D de Cocotazo (compartido por todos los escenarios).
// Todo está pensado para teléfonos sencillos: instancing, materiales Lambert,
// animación en la GPU (viento, olas, aleteo, partículas) y densidad ajustable
// en caliente (se cambia cuántas instancias se dibujan, sin reconstruir nada).
// ============================================================================
import * as THREE from "three";

export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const sm = (t) => t * t * (3 - 2 * t);
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); const u = sm(xf), v = sm(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;

// Crea el contexto que reciben los escenarios
export function makeKit({ scene, cells, Q, uTime, anims, decor, disposables }) {
  // ---------- distancia al recorrido (campo precalculado una sola vez: rápido) ----------
  const FX0 = -20, FZ0 = -16, FS = 0.25, FW = 160, FH = 128;
  const field = new Float32Array(FW * FH);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const x = FX0 + i * FS, z = FZ0 + j * FS; let d = 1e9;
    for (const [cx, cz] of cells) { const dx = Math.max(0, Math.abs(x - cx) - 0.45), dz = Math.max(0, Math.abs(z - cz) - 0.45); const q = dx * dx + dz * dz; if (q < d) d = q; }
    field[j * FW + i] = Math.sqrt(d);
  }
  function distPath(x, z) {
    const fx = (x - FX0) / FS, fz = (z - FZ0) / FS;
    if (fx < 0 || fz < 0 || fx >= FW - 1 || fz >= FH - 1) { let d = 1e9; for (const [cx, cz] of cells) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - cx) - 0.45), Math.max(0, Math.abs(z - cz) - 0.45))); return d; }
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = field[j * FW + i], b = field[j * FW + i + 1], c = field[(j + 1) * FW + i], d = field[(j + 1) * FW + i + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function freeSpots(minD, area, step, maxD = 1e9) { const out = []; for (let x = area[0]; x <= area[1]; x += step) for (let z = area[2]; z <= area[3]; z += step) { const jx = x + (hash(x, z) - 0.5) * step * 0.85, jz = z + (hash(z, x) - 0.5) * step * 0.85; const d = distPath(jx, jz); if (d >= minD && d <= maxD) out.push([jx, jz]); } return out; }
  // fuera del tablero (anillo exterior), para paisaje lejano
  function ring(n, r0, r1, sx = 1.2, sz = 0.9, seed = 1, skip = (x, z) => Math.abs(x) < 14 && Math.abs(z) < 11) { const out = []; for (let i = 0; out.length < n && i < n * 6; i++) { const a = hash(i, seed) * Math.PI * 2, r = r0 + hash(seed, i) * (r1 - r0), x = Math.cos(a) * r * sx, z = Math.sin(a) * r * sz; if (!skip(x, z)) out.push([x, z]); } return out; }
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- materiales (Lambert = barato) y viento en la GPU ----------
  const matCache = new Map();
  function lam(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (!o.wind && matCache.has(key)) return matCache.get(key);
    const { wind, ...rest } = o;
    const m = new THREE.MeshLambertMaterial({ color, ...rest });
    if (wind) addWind(m, wind);
    if (!wind) matCache.set(key, m);
    return m;
  }
  const uWind = { value: Q.wind ? 1 : 0 };
  function addWind(m, strength) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime; sh.uniforms.uWind = uWind;
      sh.vertexShader = "uniform float uTime;\nuniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 wp = instanceMatrix[3].xz;
        #else
          vec2 wp = vec2(0.0);
        #endif
        float wk = max(0.0, position.y) * ${strength.toFixed(3)} * uWind;
        transformed.x += sin(uTime * 1.7 + wp.x * 0.8 + wp.y * 0.6) * wk;
        transformed.z += cos(uTime * 1.3 + wp.x * 0.5 + wp.y * 0.9) * wk * 0.6;`);
    };
    m.customProgramCacheKey = () => "wind" + strength;
  }
  // ---------- instancias (las de decoración se pueden reducir en caliente) ----------
  const o3 = new THREE.Object3D(), cc = new THREE.Color();
  function inst(geo, mat, list, setup, { shadow = false, receive = false, dens = true } = {}) {
    if (!list.length) return null;
    // orden mezclado: al reducir la densidad se quitan objetos repartidos, no una zona entera
    const L = dens ? list.map((it, i) => [hash(i, 7.3), it]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : list;
    const m = new THREE.InstancedMesh(geo, mat, L.length);
    let col = false;
    L.forEach((it, i) => { o3.position.set(0, 0, 0); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); const c = setup(o3, it, i); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); if (c) { cc.set(c); m.setColorAt(i, cc); col = true; } });
    m.castShadow = shadow && Q.shadows; m.receiveShadow = receive && Q.shadows;
    if (dens) { m.userData.full = L.length; decor.push(m); m.count = Math.max(1, Math.round(L.length * Q.density)); }
    scene.add(m); return m;
  }
  function mesh(geo, mat, { shadow = false, receive = false } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow && Q.shadows; m.receiveShadow = receive && Q.shadows; scene.add(m); return m; }
  const tex = (w, h, draw, wrap = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; disposables.push(t); return t; };

  // ---------- cielo, luz, niebla ----------
  function lights({ sky = "#ffffff", ground = "#556644", hemi = 0.75, sun = "#fff2dc", sunI = 1.8, dir = [-12, 18, 10] }) {
    scene.add(new THREE.HemisphereLight(sky, ground, hemi));
    const L = new THREE.DirectionalLight(sun, sunI); L.position.set(...dir); L.castShadow = Q.shadows;
    if (Q.shadows) { L.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); Object.assign(L.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 80 }); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.02; }
    scene.add(L); return L;
  }
  const fog = (color, near, far) => { scene.fog = new THREE.Fog(color, near, far); };
  function sunDisc(color, pos, r = 5) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, opacity: 0.9 })); m.position.set(...pos); scene.add(m); return m; }

  // ---------- terreno (una malla con colores por vértice) ----------
  function terrain(hfn, colorFn, { w = 76, d = 60, gain = 1 } = {}) {
    const sx = Q.terrain, sz = Math.round(Q.terrain * d / w);
    const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hfn(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const nr = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { colorFn(c, p.getX(i), p.getY(i), p.getZ(i), nr.getY(i)); cols[i * 3] = c.r * gain; cols[i * 3 + 1] = c.g * gain; cols[i * 3 + 2] = c.b * gain; }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), { receive: true });
  }
  const C = (hex) => new THREE.Color(hex);

  // ---------- agua con olas (vértices en la GPU) y brillo que se desplaza ----------
  function water({ y = -0.5, color = "#2fb6d0", size = 170, opacity = 0.9, amp = 0.06, ripple = "#ffffff", shine = 60 } = {}) {
    const segs = Q.waves ? Q.waterSegs : 1;
    const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
    const map = tex(128, 128, (x, w, h) => { x.fillStyle = "#808080"; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(255,255,255,${0.15 + hash(i, 2) * 0.35})`; x.lineWidth = 1 + hash(i, 3) * 2; x.beginPath(); const cx = hash(i, 4) * w, cy = hash(i, 5) * h, r = 4 + hash(i, 6) * 12; x.arc(cx, cy, r, 0.2, 2.4); x.stroke(); } });
    map.repeat.set(size / 6, size / 6);
    const m = new THREE.MeshPhongMaterial({ color, map, transparent: opacity < 1, opacity, shininess: shine, specular: new THREE.Color(ripple).multiplyScalar(0.35), depthWrite: opacity >= 1 });
    const uAmp = { value: Q.waves ? amp : 0 };
    m.userData.amp = uAmp; m.userData.amp0 = amp;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime; sh.uniforms.uAmp = uAmp;
      sh.vertexShader = "uniform float uTime;\nuniform float uAmp;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        transformed.y += uAmp * (sin(position.x * 0.55 + uTime * 1.3) + 0.6 * sin(position.z * 0.8 + uTime * 0.9) + 0.3 * sin((position.x + position.z) * 1.7 + uTime * 2.1));`);
    };
    m.customProgramCacheKey = () => "waves";
    const wm = mesh(g, m, { receive: true }); wm.position.y = y; wm.renderOrder = -1;
    anims.push((t) => { map.offset.set(t * 0.012, t * 0.008); });
    return wm;
  }
  // cascada (textura que corre) con espuma
  function waterfall(x, z, top, bot, w, rotY = 0) {
    const t0 = tex(32, 128, (g, W, H) => { g.fillStyle = "#bfeaff"; g.fillRect(0, 0, W, H); for (let i = 0; i < 18; i++) { g.fillStyle = "#ffffff"; g.globalAlpha = 0.35 + hash(i, 1) * 0.5; g.fillRect(hash(i, 2) * 28, hash(i, 5) * 128, 3 + hash(i, 7) * 4, 16 + hash(i, 9) * 30); } });
    t0.repeat.set(Math.max(1, w), (top - bot) / 2);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, top - bot), new THREE.MeshBasicMaterial({ map: t0, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
    f.position.set(x, (top + bot) / 2, z); f.rotation.y = rotY; scene.add(f);
    const foam = new THREE.Mesh(new THREE.SphereGeometry(w * 0.6, 10, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 })); foam.scale.y = 0.25; foam.position.set(x, bot, z); scene.add(foam);
    anims.push((t) => { t0.offset.y = t * 1.6; foam.scale.x = 1 + Math.sin(t * 5) * 0.08; });
  }
  // río (cinta de agua que fluye a lo largo de una curva)
  function river(points, { width = 1.2, y = -0.1, color = "#3aa7c4", speed = 0.25 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, y, z)));
    const n = Q.level === 1 ? 40 : 90, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), tg = curve.getTangent(t), sx = -tg.z, sz = tg.x, L = Math.hypot(sx, sz) || 1; pos.push(p.x + (sx / L) * width / 2, y, p.z + (sz / L) * width / 2, p.x - (sx / L) * width / 2, y, p.z - (sz / L) * width / 2); uv.push(0, t * 30, 1, t * 30); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const map = tex(64, 64, (x, w, h) => { x.fillStyle = "#909090"; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + hash(i, 1) * 0.4})`; x.fillRect(hash(i, 2) * w, hash(i, 3) * h, 2 + hash(i, 4) * 6, 1.5); } });
    const m = new THREE.MeshLambertMaterial({ color, map, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    mesh(g, m, { receive: true });
    anims.push((t) => { map.offset.y = -t * speed; });
    return curve;
  }

  // ---------- nubes (bloques de esponja que se desplazan) ----------
  function clouds({ count = 6, y = 9, color = "#ffffff", spread = 40, speed = 0.6, scale = 1, opacity = 0.95 } = {}) {
    const parts = [];
    for (let i = 0; i < 6; i++) { const s = new THREE.IcosahedronGeometry(1, 1); s.scale(1 + hash(i, 1) * 0.6, 0.6 + hash(i, 2) * 0.3, 0.9); s.translate((i - 2.5) * 0.9, hash(i, 3) * 0.4, (hash(i, 4) - 0.5) * 0.9); parts.push(s); }
    const geo = merge(parts);
    const n = Math.max(1, Math.round(count * Q.fx));
    const list = Array.from({ length: n }, (_, i) => [(hash(i, 11) - 0.5) * spread * 2, y + hash(i, 12) * 3, -14 - hash(i, 13) * 22, (0.8 + hash(i, 14) * 1.2) * scale]);
    const m = inst(geo, new THREE.MeshLambertMaterial({ color, flatShading: true, transparent: opacity < 1, opacity }), list, (o, [x, yy, z, s]) => { o.position.set(x, yy, z); o.scale.setScalar(s); }, { dens: false });
    if (!m) return;
    const mat = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    anims.push((t) => { for (let i = 0; i < n; i++) { const [x0, yy, z, s] = list[i]; let x = ((x0 + t * speed + spread * 3) % (spread * 2)) - spread; p.set(x, yy, z); sc.setScalar(s); mat.compose(p, q, sc); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; });
  }

  // ---------- partículas (todo el movimiento en la GPU) ----------
  function particles({ count = 300, box = [-16, 16, 0.2, 6, -12, 12], color = "#ffffff", size = 0.12, drift = [0.6, 0, 0], wobble = 0.3, twinkle = 0, opacity = 0.7 } = {}) {
    const n = Math.round(count * Q.fx); if (n < 4) return;
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = mix(box[0], box[1], hash(i, 1)); pos[i * 3 + 1] = mix(box[2], box[3], hash(i, 2)); pos[i * 3 + 2] = mix(box[4], box[5], hash(i, 3)); seed[i] = hash(i, 4) * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime, uColor: { value: new THREE.Color(color) }, uSize: { value: size * 220 }, uOp: { value: opacity }, uMin: { value: new THREE.Vector3(box[0], box[2], box[4]) }, uMax: { value: new THREE.Vector3(box[1], box[3], box[5]) }, uDrift: { value: new THREE.Vector3(...drift) }, uWob: { value: wobble }, uTw: { value: twinkle } },
      vertexShader: `uniform float uTime, uSize, uWob, uTw; uniform vec3 uMin, uMax, uDrift; attribute float aSeed; varying float vA;
        void main(){ vec3 r = uMax - uMin; vec3 p = position + uDrift * uTime + vec3(sin(uTime*0.7+aSeed), sin(uTime*0.9+aSeed*1.3), cos(uTime*0.6+aSeed)) * uWob;
          p = uMin + mod(p - uMin, r);
          vA = 1.0 - uTw + uTw * (0.5 + 0.5 * sin(uTime * 3.0 + aSeed));
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uSize / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOp; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor, uOp * vA * smoothstep(0.5, 0.1, d)); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts); return pts;
  }

  // ---------- vegetación ----------
  function palms(spots, { trunk = "#8a5f36", leaves = ["#3fae3a", "#2c8e33"], nuts = "#5a3518", h = 1.7, wind = 0.05 } = {}) {
    const T = [], F = [], N = [];
    spots.forEach(([x, y, z, s], i) => {
      const lean = (hash(i, 4) - 0.5) * 0.5, lz = (hash(i, 8) - 0.5) * 0.5, top = [x + lean * s * 1.6, y + h * s, z + lz * s * 1.6];
      for (let k = 0; k < 6; k++) { const t = k / 6; T.push([x + lean * s * 1.6 * t * t, y + h * s * t + 0.14 * s, z + lz * s * 1.6 * t * t, s * (1 - t * 0.3)]); }
      for (let k = 0; k < 7; k++) F.push([top, (k / 7) * Math.PI * 2 + i, s]);
      N.push([top[0], top[1] - 0.1 * s, top[2], s]);
    });
    inst(new THREE.CylinderGeometry(0.08, 0.1, 0.32, 6), lam(trunk), T, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    const leaf = new THREE.ConeGeometry(0.14, 1.1, 4, 1); leaf.scale(1, 1, 0.18); leaf.translate(0, 0.55, 0); leaf.rotateZ(-1.15);
    inst(leaf, lam("#ffffff", { flatShading: true, wind }), F, (o, [p, a, s], i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, a, 0); o.scale.setScalar(s); return leaves[i % leaves.length]; }, { shadow: true });
    if (nuts) inst(new THREE.SphereGeometry(0.09, 6, 5), lam(nuts), N, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
  }
  // palma real / chaguaramo (tronco alto y liso) y moriche (abanico)
  function chaguaramos(spots) { palms(spots, { trunk: "#b7b0a2", h: 2.6, leaves: ["#3f9e3a", "#2f8a35"], nuts: null }); }
  function moriches(spots) {
    const T = [], F = [];
    spots.forEach(([x, y, z, s], i) => { for (let k = 0; k < 6; k++) T.push([x, y + 0.2 * s + k * 0.33 * s, z, s]); for (let k = 0; k < 9; k++) F.push([x, y + 2.1 * s, z, (k / 9) * Math.PI * 2 + i, s]); });
    inst(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 6), lam("#8c7356"), T, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    const fan = new THREE.CircleGeometry(0.55, 7, 0, Math.PI * 0.9); fan.rotateX(-Math.PI / 2 + 0.5); fan.translate(0, 0.1, 0.28);
    inst(fan, lam("#ffffff", { side: THREE.DoubleSide, wind: 0.08 }), F, (o, [x, y, z, a, s], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); return i % 2 ? "#5fa83a" : "#4b9431"; }, { shadow: true });
  }
  function roundTrees(spots, greens = ["#2f9e44", "#47b648"], trunk = "#6b4426", k = 1, { detail = 1, wind = 0.04 } = {}) {
    inst(new THREE.CylinderGeometry(0.07, 0.1, 0.6, 5), lam(trunk), spots, (o, [x, y, z, s]) => { o.position.set(x, y + 0.3 * s * k, z); o.scale.setScalar(s * k); }, { shadow: true });
    inst(new THREE.IcosahedronGeometry(0.42, detail), lam("#ffffff", { flatShading: true, wind }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + 0.8 * s * k, z); o.scale.set(s * k, s * k * 1.1, s * k); o.rotation.y = i; return greens[i % greens.length]; }, { shadow: true });
  }
  // LOD: lo lejano usa la versión más simple de la geometría
  const farTrees = (spots, greens, trunk, k) => roundTrees(spots, greens, trunk, k, { detail: 0, wind: 0 });
  function pines(spots, col = "#2f6b3a", snow = null) {
    inst(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 5), lam("#5a3a1e"), spots, (o, [x, y, z, s]) => { o.position.set(x, y + 0.2 * s, z); o.scale.setScalar(s); }, { shadow: true });
    for (const [h, r, yy] of [[0.7, 0.42, 0.55], [0.55, 0.32, 0.9], [0.4, 0.2, 1.2]]) inst(new THREE.ConeGeometry(r, h, 7), lam(col, { flatShading: true, wind: 0.03 }), spots, (o, [x, y, z, s]) => { o.position.set(x, y + yy * s, z); o.scale.setScalar(s); }, { shadow: true });
    if (snow) inst(new THREE.ConeGeometry(0.13, 0.18, 7), lam(snow, { flatShading: true }), spots, (o, [x, y, z, s]) => { o.position.set(x, y + 1.36 * s, z); o.scale.setScalar(s); });
  }
  // cardón (cactus columnar) y tuna
  function cacti(spots, col = "#4f8f3a") {
    const m = lam(col, { flatShading: true });
    const main = new THREE.CylinderGeometry(0.12, 0.14, 1.2, 8); main.translate(0, 0.6, 0);
    const armR = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 6); armR.translate(0.26, 0.85, 0); const elR = new THREE.CylinderGeometry(0.07, 0.07, 0.22, 6); elR.rotateZ(Math.PI / 2); elR.translate(0.16, 0.6, 0);
    const armL = new THREE.CylinderGeometry(0.07, 0.07, 0.36, 6); armL.translate(-0.22, 0.7, 0); const elL = new THREE.CylinderGeometry(0.06, 0.06, 0.18, 6); elL.rotateZ(Math.PI / 2); elL.translate(-0.13, 0.52, 0);
    inst(merge([main, armR, elR, armL, elL]), m, spots, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i * 1.3; }, { shadow: true });
  }
  // frailejón (roseta de hojas plateadas sobre tallo, con flores amarillas)
  function frailejones(spots) {
    inst(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 6).translate(0, 0.25, 0), lam("#6e5a3e"), spots, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    const leaf = new THREE.ConeGeometry(0.06, 0.42, 4); leaf.translate(0, 0.21, 0); leaf.rotateZ(0.7);
    const ros = []; for (let k = 0; k < 10; k++) { const l = leaf.clone(); l.rotateY((k / 10) * Math.PI * 2); ros.push(l); }
    inst(merge(ros).translate(0, 0.5, 0), lam("#b9c7a6", { flatShading: true, wind: 0.04 }), spots, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    inst(new THREE.SphereGeometry(0.06, 6, 4), lam("#ffd23d"), spots, (o, [x, y, z, s]) => { o.position.set(x + 0.05 * s, y + 0.78 * s, z); o.scale.setScalar(s); });
  }
  // ceiba gigante (raíces tabulares, copa ancha) con lianas
  function ceibas(spots) {
    inst(new THREE.CylinderGeometry(0.22, 0.42, 3.2, 7).translate(0, 1.6, 0), lam("#8b7a62", { flatShading: true }), spots, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    const crown = []; for (let k = 0; k < 4; k++) { const c = new THREE.IcosahedronGeometry(0.9, 1); c.scale(1.2, 0.55, 1.1); c.translate(Math.cos(k * 1.6) * 0.8, 3.3 + (k % 2) * 0.3, Math.sin(k * 1.6) * 0.7); crown.push(c); }
    inst(merge(crown), lam("#2f7f36", { flatShading: true, wind: 0.015 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i; }, { shadow: true });
    const lianas = []; spots.forEach(([x, y, z, s], i) => { for (let k = 0; k < 3; k++) lianas.push([x + Math.cos(k * 2 + i) * 0.9 * s, y + 1.9 * s, z + Math.sin(k * 2 + i) * 0.8 * s, s]); });
    inst(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 3), lam("#3d5a26", { wind: 0.05 }), lianas, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); });
  }
  // mangle (raíces zancudas)
  function mangroves(spots) {
    const roots = []; for (let k = 0; k < 6; k++) { const r = new THREE.CylinderGeometry(0.02, 0.03, 0.6, 3); r.rotateZ(0.6); r.translate(0.18, 0.2, 0); r.rotateY((k / 6) * Math.PI * 2); roots.push(r); }
    const trunk = new THREE.CylinderGeometry(0.05, 0.07, 0.6, 5); trunk.translate(0, 0.55, 0); roots.push(trunk);
    inst(merge(roots), lam("#6b5236"), spots, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    inst(new THREE.IcosahedronGeometry(0.45, 1).scale(1.2, 0.7, 1.1).translate(0, 1.05, 0), lam("#2f7a3a", { flatShading: true, wind: 0.03 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i; }, { shadow: true });
  }
  function bushes(spots, colors = ["#3f9e3a", "#57b043"], size = 0.28) { inst(new THREE.IcosahedronGeometry(size, 0).scale(1.2, 0.8, 1), lam("#ffffff", { flatShading: true, wind: 0.05 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + size * 0.5 * s, z); o.scale.setScalar(s); o.rotation.y = i; return colors[i % colors.length]; }); }
  function rocks(spots, color = "#a89f92", size = 0.25) { inst(new THREE.DodecahedronGeometry(size, 0), lam(color, { flatShading: true }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y + size * 0.3 * s, z); o.scale.set(s * 1.3, s * 0.75, s); o.rotation.y = i; }, { shadow: true }); }
  function flowers(spots, colors = ["#ff5f8f", "#ffd23d", "#ffffff", "#b48cff"]) { inst(new THREE.SphereGeometry(0.06, 5, 4), lam("#ffffff"), spots, (o, [x, y, z], i) => { o.position.set(x, y + 0.05, z); return colors[i % colors.length]; }); }
  const grassTufts = (spots, color = "#c9b25a") => { const b = []; for (let k = 0; k < 5; k++) { const c = new THREE.ConeGeometry(0.03, 0.4, 3); c.rotateZ((k - 2) * 0.25); c.translate((k - 2) * 0.05, 0.2, 0); b.push(c); } inst(merge(b), lam(color, { wind: 0.25 }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i; }); };

  // ---------- arquitectura (piezas instanciadas) ----------
  // casas con techo de tejas: list = [x, y, z, s, rotY, colorPared]
  function houses(list, { roof = "#b5482e", trim = "#ffffff", door = "#5a3a1e", w = 0.9, d = 0.7, h = 0.55 } = {}) {
    inst(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), lam("#ffffff"), list, (o, [x, y, z, s, r, c]) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; return c || "#f4ead6"; }, { shadow: true, receive: true });
    const rr = (d / 2) * 1.25, rf = new THREE.CylinderGeometry(rr, rr, w * 1.15, 3, 1); rf.rotateZ(Math.PI / 2); rf.rotateX(-Math.PI / 2); rf.scale(1, 0.55, 1); rf.translate(0, h + rr * 0.275, 0);
    inst(rf, lam(roof, { flatShading: true }), list, (o, [x, y, z, s, r]) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; }, { shadow: true });
    const dg = new THREE.BoxGeometry(0.16, 0.3, 0.02).translate(0, 0.15, d / 2 + 0.005), wl = new THREE.BoxGeometry(0.14, 0.14, 0.02).translate(-0.27, 0.3, d / 2 + 0.005), wr = new THREE.BoxGeometry(0.14, 0.14, 0.02).translate(0.27, 0.3, d / 2 + 0.005);
    inst(merge([dg, wl, wr]), lam(door), list, (o, [x, y, z, s, r]) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; });
  }
  // iglesia/catedral colonial con campanario
  function church(x, y, z, s = 1, rot = 0, { wall = "#f4ead6", roof = "#b5482e", accent = "#d9b25a" } = {}) {
    const g = new THREE.Group(), W = lam(wall), R = lam(roof, { flatShading: true }), A = lam(accent);
    const nave = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 2.2), W); nave.position.y = 0.4; g.add(nave);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.3, 3).rotateX(-Math.PI / 2).scale(1, 0.6, 1), R); rf.position.y = 0.8 + 0.24; g.add(rf);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.9, 0.5), W); tower.position.set(0.45, 0.95, 1.05); g.add(tower);
    const bell = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), A); bell.position.set(0.45, 1.75, 1.05); g.add(bell);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.45, 4), R); cap.rotation.y = Math.PI / 4; cap.position.set(0.45, 2.15, 1.05); g.add(cap);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.03), lam("#5a3a1e")); door.position.set(-0.15, 0.22, 1.11); g.add(door);
    g.traverse((m) => { if (m.isMesh) { m.castShadow = Q.shadows; m.receiveShadow = Q.shadows; } });
    g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rot; scene.add(g); return g;
  }
  // churuata (vivienda indígena de techo cónico de palma)
  function churuatas(list) {
    inst(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10).translate(0, 0.17, 0), lam("#a8875a"), list, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
    inst(new THREE.ConeGeometry(0.75, 0.9, 10).translate(0, 0.8, 0), lam("#c9a65a", { flatShading: true }), list, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true });
  }
  // peñero (bote de pescadores) que se mece
  function boats(list, colors = ["#e8394a", "#2f7ff0", "#f5c51c", "#2fbf5a"]) {
    const hull = new THREE.CylinderGeometry(0.22, 0.12, 1.3, 8, 1, false, 0, Math.PI); hull.rotateZ(Math.PI / 2); hull.rotateX(-Math.PI / 2); hull.rotateY(Math.PI / 2); hull.scale(1, 0.7, 1);
    const m = inst(hull, lam("#ffffff", { side: THREE.DoubleSide }), list, (o, [x, y, z, s, r], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; return colors[i % colors.length]; }, { dens: false });
    if (!m || !Q.waves) return;
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    anims.push((t) => { list.forEach(([x, y, z, s, r], i) => { e.set(Math.sin(t * 1.3 + i) * 0.08, r, Math.sin(t * 1.1 + i * 2) * 0.1); q.setFromEuler(e); p.set(x, y + Math.sin(t * 1.5 + i) * 0.04, z); sc.setScalar(s); mat.compose(p, q, sc); m.setMatrixAt(i, mat); }); m.instanceMatrix.needsUpdate = true; });
  }
  // faro
  function lighthouse(x, y, z, s = 1) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 10), lam("#ffffff")); body.position.y = 1.1; g.add(body);
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.235 + k * 0.03, 0.245 + k * 0.03, 0.22, 10), lam("#d43a2a")); b.position.y = 1.7 - k * 0.6; g.add(b); }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 8), new THREE.MeshBasicMaterial({ color: "#fff3a0" })); lamp.position.y = 2.35; g.add(lamp);
    const capm = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 10), lam("#2a2a2a")); capm.position.y = 2.62; g.add(capm);
    g.traverse((m) => { if (m.isMesh) m.castShadow = Q.shadows; });
    g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    anims.push((t) => { lamp.material.color.setHSL(0.15, 1, 0.6 + Math.max(0, Math.sin(t * 2)) * 0.3); });
  }
  // montañas (conos con ruido), con nieve opcional
  function mountains(list, { color = "#7d8a6a", snow = null, seg = 9 } = {}) {
    list.forEach(([x, z, r, h, y0 = -2], i) => {
      const g = new THREE.ConeGeometry(r, h, seg, 4), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const yy = p.getY(k); if (yy > h / 2 - 0.01) continue; const f = 1 + (hash(k, i) - 0.5) * 0.35; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); p.setY(k, yy + (hash(i, k) - 0.5) * h * 0.08); }
      g.computeVertexNormals();
      const m = mesh(g, lam(color, { flatShading: true })); m.position.set(x, y0 + h / 2, z);
      if (snow) { const s = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, seg), lam(snow, { flatShading: true })); s.position.set(x, y0 + h - h * 0.18 + 0.02, z); scene.add(s); }
    });
  }
  function tepui(x, z, r, h, y0 = -6.6, { wall = "#c4644a", top = "#5bb23f" } = {}) {
    const g = new THREE.CylinderGeometry(r, r * 1.15, h, 16, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vz = p.getZ(i), a = Math.atan2(vz, vx), k = 1 + (hash(Math.round(a * 4), 3) - 0.5) * 0.28; p.setX(i, vx * k); p.setZ(i, vz * k); }
    g.computeVertexNormals();
    const m = mesh(g, lam(wall, { flatShading: true })); m.position.set(x, y0 + h / 2, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.4, 16), lam(top, { flatShading: true })); t.position.set(x, y0 + h + 0.1, z); scene.add(t);
    return y0 + h;
  }
  // arrecife: manchas de coral de colores bajo el agua clara
  function reef(spots, colors = ["#ff7f6a", "#ffb347", "#c86ad8", "#ffd23d", "#5fd0a0"]) { inst(new THREE.IcosahedronGeometry(0.3, 0).scale(1.2, 0.45, 1), lam("#ffffff", { flatShading: true }), spots, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i; return colors[i % colors.length]; }); }

  return { THREE, Q, uTime, anims, hash, fbm, sm, mix, clamp01, C, distPath, freeSpots, ring, lam, addWind, inst, mesh, tex, merge, lights, fog, sunDisc, terrain, water, waterfall, river, clouds, particles, palms, chaguaramos, moriches, roundTrees, farTrees, pines, cacti, frailejones, ceibas, mangroves, bushes, rocks, flowers, grassTufts, houses, church, churuatas, boats, lighthouse, mountains, tepui, reef, uWind };
}

// une varias geometrías en una sola (menos llamadas de dibujo)
export function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const names = ["position", "normal", "uv", "color", "aWing"].filter((n) => parts.every((p) => p.attributes[n]));
  const out = new THREE.BufferGeometry();
  for (const n of names) {
    const sz = parts[0].attributes[n].itemSize, total = parts.reduce((a, p) => a + p.attributes[n].count, 0), arr = new Float32Array(total * sz);
    let o = 0; for (const p of parts) { arr.set(p.attributes[n].array, o); o += p.attributes[n].array.length; }
    out.setAttribute(n, new THREE.BufferAttribute(arr, sz));
  }
  parts.forEach((p, i) => { if (p !== list[i]) p.dispose(); });
  list.forEach((g) => g.dispose());
  return out;
}
