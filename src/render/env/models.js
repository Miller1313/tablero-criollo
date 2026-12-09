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

// list: [{ x, y, z, w, h, ry }] (w = ancho que debe ocupar, h = alto)
// fallback(): construye el modelo hecho por código y devuelve los objetos creados (se quitan si llega el .glb)
// En modelos.json cada ranura puede ser un archivo ("barco.glb") o una lista de archivos
// (["edificio-a.glb", "rascacielos.glb", …]): con lista, a cada copia le toca el modelo cuya
// proporción alto/ancho se parece más a la que pide el tablero, y se reparten para variar.
// "<ranura>_bajo" (opcional) se usa en calidad baja en lugar de la lista normal.
export function slot(k, name, list, fallback, { fit = "h" } = {}) {
  const fb = (fallback && fallback()) || [];
  if (!list.length) return;
  manifest(k.biomeId).then(async (man) => {
    if (!man) return;
    let files = (k.Q && k.Q.name === "bajo" && man[name + "_bajo"]) || man[name];
    if (!files) return;
    if (!Array.isArray(files)) files = [files];
    const THREE = k.THREE, ld = await loader();
    const models = (await Promise.all(files.map((f) => ld.loadAsync(`models/${k.biomeId}/${f}`).catch(() => null)))).filter(Boolean).map((gltf) => {
      const root = gltf.scene; root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const norm = new THREE.Matrix4().makeTranslation(-ctr.x, -box.min.y, -ctr.z);       // centrado en x/z, apoyado en el suelo
      const parts = []; root.traverse((o) => { if (o.isMesh) parts.push(o); });
      return { size, norm, parts, ratio: size.y / Math.max(size.x, size.z, 0.001), items: [] };
    });
    if (!models.length) return;
    // reparto: el modelo de proporción más parecida (entre los 3 mejores, alternando para variar)
    list.forEach((it, i) => {
      if (models.length === 1) { models[0].items.push(it); return; }
      const want = Math.log((it.h || 1) / Math.max(it.w || 1, 0.001));
      const best = models.map((m, j) => [Math.abs(Math.log(m.ratio) - want), j]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(3, models.length));
      models[best[i % best.length][1]].items.push(it);
    });
    const M = new THREE.Matrix4(), S = new THREE.Matrix4(), R = new THREE.Matrix4(), T = new THREE.Matrix4();
    for (const md of models) {
      if (!md.items.length) continue;
      for (const p of md.parts) {
        const geo = p.geometry.clone(); geo.applyMatrix4(p.matrixWorld); geo.applyMatrix4(md.norm);
        const im = new THREE.InstancedMesh(geo, p.material, md.items.length);
        md.items.forEach((it, i) => {
          const s = fit === "w" ? (it.w || 1) / Math.max(md.size.x, md.size.z, 0.001) : (it.h || 1) / Math.max(md.size.y, 0.001);
          S.makeScale(s, s, s); R.makeRotationY(it.ry || 0); T.makeTranslation(it.x, it.y || 0, it.z);
          M.copy(T).multiply(R).multiply(S); im.setMatrixAt(i, M);
        });
        im.castShadow = k.Q.shadows; im.receiveShadow = k.Q.shadows;
        k.add(im);
      }
    }
    fb.forEach((o) => { if (o && o.parent) o.parent.remove(o); });
    k.shadowsDirty && k.shadowsDirty();
  }).catch(() => {});
}
