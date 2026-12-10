// ============================================================================
// CARACAS · Distrito Capital — el tablero como una maqueta con FONDO DE IMAGEN:
// El Ávila de fondo cargado como textura desde una imagen (backdrop plane),
// Hotel Humboldt, teleférico, autopistas con carros, puentes, la Esfera de Soto,
// fuente central, Plaza Bolívar + Catedral, UCV con su reloj, Parque del Este y El Hatillo.
// Las casillas, escaleras, túneles y mazos los pone el motor 3D encima (no se tocan).
// ============================================================================
export default function caracas(k) {
  const { THREE, hash, fbm, C } = k;
  k.lights({ sky: "#dbeeff", ground: "#5c5c4a", hemi: 0.65, sun: "#ffe8bd", sunI: 1.85, dir: [-10, 22, 12] });
  k.fog("#cde4f4", 60, 130);
  const lin = (c) => new THREE.Color(c);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, ZB = -17.5;

  // hfn ahora es plano o rampa ligera para los elementos al pie del fondo
  const hfn = (x, z) => {
    if (x < X0 || x > X1 || z > Z1 || z < ZB) return -0.75;
    if (z >= Z0) return -0.02;
    return -0.02; // Al ser plano el fondo, la altura de base es uniforme
  };
  const inBoard = (x, z) => x > X0 + 0.12 && x < X1 - 0.12 && z > Z0 + 0.12 && z < Z1 - 0.12;
  const free = (x, z, d = 0.5) => inBoard(x, z) && k.distPath(x, z) > d && k.notReserved2([x, z]);

  // ---------------- FONDO: Imagen de El Ávila (Plano Backdrop) ----------------
  {
    // Carga la imagen del fondo (ajusta la ruta a tu carpeta de assets)
    const textureLoader = new THREE.TextureLoader();
    const bgTex = textureLoader.load("assets/fondo-avila.jpg", (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
    });

    // Dimensiones del fondo: cubre todo el ancho X0 a X1 y se eleva verticalmente
    const bgWidth = X1 - X0;
    const bgHeight = 6.8; // Altura del cartel y la montaña

    const bgGeo = new THREE.PlaneGeometry(bgWidth, bgHeight);
    const bgMat = new THREE.MeshBasicMaterial({
      map: bgTex,
      side: THREE.DoubleSide,
      transparent: false
    });

    const backdrop = new THREE.Mesh(bgGeo, bgMat);
    // Posicionado en el borde trasero (Z0) y ligeramente inclinado hacia adelante (un diorama)
    backdrop.position.set(0, bgHeight / 2 - 0.2, Z0 - 0.1);
    backdrop.rotation.set(-0.08, 0, 0); // Inclinación natural hacia la cámara
    k.add(backdrop);
  }

  // ---------------- autopistas y calles ----------------
  const RX = 0.35, RZ = -0.35, RR = 1.2;
  const circle = (n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [RX + Math.cos(a) * RR, RZ + Math.sin(a) * RR];
  });
  const ROADS = [
    { w: 0.82, hw: true, pts: [[1.45, Z0], [1.35, -6.2], [1.1, -2.7], [RX + 0.85, RZ - RR + 0.15]] },
    { w: 0.82, hw: true, pts: [[RX + 0.65, RZ + RR - 0.1], [1.45, 2.5], [1.8, 5.6], [2.1, Z1]] },
    { w: 0.75, hw: true, pts: [[RX - RR + 0.1, RZ + 0.25], [-2.8, 1.4], [-5.4, 3.3], [-8.4, 5.6], [X0, 6.4]] },
    { w: 0.62, hw: true, loop: true, pts: circle() },
    { w: 0.52, pts: [[X0, 8.9], [X1, 8.9]] },
    { w: 0.48, pts: [[X0, -9.45], [X1, -9.