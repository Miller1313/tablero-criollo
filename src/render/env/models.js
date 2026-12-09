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

// list: [{ x, y, z, w, h, ry, color }] (w = ancho que debe ocupar, h = alto)
// fallback(): construye el modelo hecho por código y devuelve los objetos creados (se quitan si llega el .glb)
export function slot(k, name, list, fallback, { fit = "h" } = {}) {
  const fb = (fallback && fallback()) || [];
  if (!list.length) return;
  manifest(k.biomeId).then(async (man) => {
    const file = man && man[name]; if (!file) return;
    const THREE = k.THREE;
    const gltf = await (await loader()).loadAsync(`models/${k.biomeId}/${file}`);
    const root = gltf.scene; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    // normaliza: centrado en x/z, apoyado en el suelo
    const norm = new THREE.Matrix4().makeTranslation(-ctr.x, -box.min.y, -ctr.z);
    const parts = []; root.traverse((o) => { if (o.isMesh) parts.push(o); });
    const M = new THREE.Matrix4(), S = new THREE.Matrix4(), R = new THREE.Matrix4(), T = new THREE.Matrix4(), out = [];
    for (const p of parts) {
      const geo = p.geometry.clone(); geo.applyMatrix4(p.matrixWorld); geo.applyMatrix4(norm);
      const mat = p.material;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => {
        const s = fit === "w" ? (it.w || 1) / Math.max(size.x, size.z, 0.001) : (it.h || 1) / Math.max(size.y, 0.001);
        S.makeScale(s, s, s); R.makeRotationY(it.ry || 0); T.makeTranslation(it.x, it.y || 0, it.z);
        M.copy(T).multiply(R).multiply(S); im.setMatrixAt(i, M);
      });
      im.castShadow = k.Q.shadows; im.receiveShadow = k.Q.shadows;
      k.add(im); out.push(im);
    }
    fb.forEach((o) => { if (o && o.parent) o.parent.remove(o); });
    k.shadowsDirty && k.shadowsDirty();
  }).catch(() => {});
}
