// ============================================================================
// Modelos 3D externos (.glb) opcionales para los escenarios.
// Cada escenario tiene "ranuras" (edificio, carro, barco, árbol…). Si en
// public/models/<escenario>/modelos.json aparece un archivo para esa ranura, el juego
// lo descarga y lo usa EN LUGAR del modelo hecho por código; si no, se queda el de código.
// Las copias se dibujan con instancias (una llamada de dibujo por pieza del modelo),
// así 40 edificios iguales cuestan casi lo mismo que uno.
// ============================================================================
const manifests = {};
let loaderP = null;

function manifest(biome) {
  if (!manifests[biome]) manifests[biome] = fetch(`models/${biome}/modelos.json`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return manifests[biome];
}
async function loader() {
  if (!loaderP) loaderP = import("three/examples/jsm/loaders/GLTFLoader.js").then((m) => new m.GLTFLoader());
  return loaderP;
}

// Límites para que un modelo pesado no tumbe los FPS (por calidad: bajo / medio / alto).
// "repetido" = ranuras con muchas copias (árboles, edificios…); "único" = una o pocas copias (barco, hotel…).
// Un modelo que pase el límite NO se usa: se usan los otros de la lista o, si no queda ninguno, el de código.
const LIM = {
  bajo:  { rep: 2500, uni: 20000,  mb: 4,  tex: 512 },
  medio: { rep: 4000, uni: 50000,  mb: 8,  tex: 1024 },
  alto:  { rep: 8000, uni: 120000, mb: 16, tex: 1024 },
};
const triCount = (j) => { let t = 0; for (const m of j.meshes || []) for (const p of m.primitives || []) { const a = j.accessors[p.indices != null ? p.indices : p.attributes.POSITION]; t += Math.floor(((a && a.count) || 0) / 3); } return t; };
// encoge texturas grandes (una de 4096 px ocupa 64 MB de memoria de video; a 1024, 4 MB)
function shrinkTextures(root, max) {
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const key in m) {
      const t = m[key];
      if (!t || !t.isTexture || done.has(t) || !t.image) continue; done.add(t);
      const im = t.image, w = im.width || 0, h = im.height || 0;
      if (Math.max(w, h) <= max) continue;
      const sc = max / Math.max(w, h), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
      try { cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); if (im.close) im.close(); t.image = cv; t.needsUpdate = true; } catch {}
    }
  });
}
async function loadOne(k, f, lim, perCopy) {
  const url = `models/${k.biomeId}/${f}`;
  try {
    const head = await fetch(url, { method: "HEAD" }).catch(() => null);
    const len = head && +head.headers.get("content-length");
    if (len && len > lim.mb * 1048576) { console.warn(`[modelos] ${f} pesa ${(len / 1048576).toFixed(1)} MB (máx. ${lim.mb} MB en esta calidad): no se usa`); return null; }
    const buf = await fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))));
    if (buf.byteLength > lim.mb * 1048576) { console.warn(`[modelos] ${f} es muy pesado: no se usa`); return null; }
    if (f.toLowerCase().endsWith(".glb")) {                                   // cuenta triángulos ANTES de armarlo
      const dv = new DataView(buf), L = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, L)));
      const tris = triCount(j), max = perCopy ? lim.rep : lim.uni;
      if (tris > max) { console.warn(`[modelos] ${f} tiene ${tris} triángulos (máx. ${max} en esta calidad): no se usa`); return null; }
    }
    const base = url.slice(0, url.lastIndexOf("/") + 1);
    return await new Promise((res, rej) => loader().then((ld) => ld.parse(buf, base, res, rej)));
  } catch (e) { console.warn(`[modelos] no se pudo cargar ${f}`, e); return null; }
}

const liteCache = new WeakMap();
function lite(THREE, m) {
  if (Array.isArray(m)) return m.map((x) => lite(THREE, x));
  if (!m || m.isMeshLambertMaterial || m.isMeshBasicMaterial) return m;
  if (liteCache.has(m)) return liteCache.get(m);
  const L = new THREE.MeshLambertMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, transparent: !!m.transparent, opacity: m.opacity ?? 1, alphaTest: m.alphaTest || (m.map && m.transparent ? 0.5 : 0), side: m.side, vertexColors: !!m.vertexColors });
  if (L.alphaTest) L.transparent = false;
  liteCache.set(m, L); return L;
}

// list: [{ x, y, z, w, h, ry }] (w = ancho que debe ocupar, h = alto)
// fallback(): construye el modelo hecho por código y devuelve los objetos creados (se quitan si llega el .glb)
// En modelos.json cada ranura puede ser un archivo ("barco.glb") o una lista de archivos: con lista,
// a cada copia le toca el modelo de proporción alto/ancho más parecida, alternando para variar.
// "<ranura>_bajo" (opcional) se usa en calidad baja; si no existe, se usa la lista normal.
export function slot(k, name, list, fallback, { fit = "h", shadow = true } = {}) {
  const fb = (fallback && fallback()) || [];
  if (!list.length) return;
  manifest(k.biomeId).then(async (man) => {
    if (!man) return;
    const tier = (k.Q && k.Q.name) || "medio", lim = LIM[tier] || LIM.medio, perCopy = list.length > 3;
    let files = (tier === "bajo" && man[name + "_bajo"]) || man[name];
    if (!files) return;
    if (!Array.isArray(files)) files = [files];
    const THREE = k.THREE;
    const models = (await Promise.all(files.map((f) => loadOne(k, f, lim, perCopy)))).filter(Boolean).map((gltf) => {
      const root = gltf.scene; root.updateMatrixWorld(true);
      shrinkTextures(root, lim.tex);
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const norm = new THREE.Matrix4().makeTranslation(-ctr.x, -box.min.y, -ctr.z);       // centrado en x/z, apoyado en el suelo
      const parts = []; root.traverse((o) => { if (o.isMesh) parts.push(o); });
      return { size, norm, parts, ratio: size.y / Math.max(size.x, size.z, 0.001), items: [] };
    });
    if (!models.length) return;                                              // ninguno sirvió: se queda el de código
    list.forEach((it, i) => {
      if (models.length === 1) { models[0].items.push(it); return; }
      const want = Math.log((it.h || 1) / Math.max(it.w || 1, 0.001));
      const best = models.map((m, j) => [Math.abs(Math.log(m.ratio) - want), j]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(3, models.length));
      models[best[i % best.length][1]].items.push(it);
    });
    const M = new THREE.Matrix4(), S = new THREE.Matrix4(), R = new THREE.Matrix4(), T = new THREE.Matrix4();
    const dens = perCopy && k.Q.density ? k.Q.density : 1;                  // en calidad baja se ponen menos copias
    for (const md of models) {
      if (!md.items.length) continue;
      // copias repartidas por todo el tablero (no se quita una zona entera)
      const keep = dens >= 1 ? md.items : md.items.filter((_, i) => Math.floor((i + 1) * dens) > Math.floor(i * dens));
      const n = Math.max(1, keep.length);
      for (const p of md.parts) {
        const geo = p.geometry.clone(); geo.applyMatrix4(p.matrixWorld); geo.applyMatrix4(md.norm);
        // con muchas copias (árboles, palmas…) el material PBR del modelo se cambia por uno simple (Lambert):
        // se ve casi igual y cuesta mucho menos por pixel en el teléfono
        const mat = perCopy ? lite(THREE, p.material) : p.material;
        const im = new THREE.InstancedMesh(geo, mat, n);
        (keep.length ? keep : md.items.slice(0, 1)).forEach((it, i) => {
          const s = fit === "w" ? (it.w || 1) / Math.max(md.size.x, md.size.z, 0.001) : (it.h || 1) / Math.max(md.size.y, 0.001);
          S.makeScale(s, s, s); R.makeRotationY(it.ry || 0); T.makeTranslation(it.x, it.y || 0, it.z);
          M.copy(T).multiply(R).multiply(S); im.setMatrixAt(i, M);
        });
        if (perCopy && k.decor && dens > 0) { im.userData.full = n / dens; k.decor.push(im); im.count = Math.min(n, Math.max(1, Math.round(im.userData.full * (k.Q.density || 1)))); }  // el ajuste automático de calidad también puede quitar copias
        im.castShadow = k.Q.shadows && shadow; im.receiveShadow = k.Q.shadows && shadow && !perCopy;
        k.add(im);
      }
    }
    fb.forEach((o) => { if (o && o.parent) o.parent.remove(o); });
    k.shadowsDirty && k.shadowsDirty();
  }).catch(() => {});
}
