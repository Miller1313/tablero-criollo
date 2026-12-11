// ============================================================================
// SALTO ÁNGEL - CANAIMA: el tablero y su entorno son la ilustración del tablero (public/fondos/canaimafoto-piso.jpg y
// canaimafoto-entorno.jpg), vista con la misma inclinación de la imagen. Las casillas (mapa L) van por los caminos.
// Lo común (planos de la imagen, pasarelas, vegetación con tus modelos) está en fotobase.js.
// ============================================================================
import { fotoBase } from "./fotobase.js";

export default function canaimafoto(k) {
  const { THREE, hash } = k;
  const b = fotoBase(k, {
    id: "canaimafoto", far: "#2c582c", fog: "#b6cdcf", sign: [-0.2,-15.27],
    walk: [[-4.5,4,-3.5,4],[-3.5,4,-2.5,4],[-0.5,8,-0.5,7],[-0.5,7,-0.5,6],[-3.5,2,-3.5,1],[-3.5,1,-3.5,0],[-2.5,-3,-1.5,-3],[-1.5,-3,-0.5,-3],[-3.5,-5,-4.5,-5],[-4.5,-5,-4.5,-4],[-4.5,-4,-4.5,-3],[-4.5,-3,-5.5,-3],[-7.5,-6,-6.5,-6],[-6.5,-6,-5.5,-6],[10.5,-2,10.5,-1],[10.5,-1,10.5,0],[10.5,4,10.5,5],[10.5,5,10.5,6],[10.5,6,10.5,7],[10.5,7,10.5,8],[3.5,5,3.5,4],[3.5,4,3.5,3],[3.5,3,3.5,2]], wcells: [[-3.5,4],[-0.5,7],[-3.5,1],[-1.5,-3],[-4.5,-5],[-4.5,-3],[-6.5,-6],[10.5,-1],[10.5,5],[10.5,7],[3.5,4],[3.5,3]],
    veg: [{ slot: "palmera", pts: [[3.46,-7.02,0.43],[2.76,-5.9,0.45],[5.11,0.07,0.49],[-12.22,9.16,0.45],[11.9,-6.5,0.51],[7.46,-4.35,0.52],[6.33,8.47,0.51],[9.67,-6.78,0.49],[3.67,-9.17,0.46],[-12.07,3.49,0.55],[-4.21,-9.25,0.47],[-7.0,2.94,0.52],[-3.62,-3.19,0.45],[-12.25,8.26,0.45],[-12.18,-8.97,0.52],[-10.86,-9.06,0.55],[-5.26,-8.86,0.52],[-8.12,-1.62,0.47],[-9.0,-4.0,0.55],[-9.69,-4.57,0.52],[11.56,-8.96,0.51],[-11.56,2.12,0.45],[11.31,-5.43,0.54],[-6.36,2.32,0.47],[-11.1,-6.85,0.49],[-11.58,-4.96,0.47],[0.49,2.62,0.45],[11.57,7.9,0.48],[-11.72,6.53,0.55],[12.17,-7.18,0.49],[12.29,7.88,0.47],[-3.56,-3.94,0.46],[-12.18,7.29,0.46],[9.54,-9.36,0.47],[9.69,-3.19,0.49],[-0.14,-9.31,0.46],[-11.76,-5.65,0.51],[-11.29,1.12,0.46],[-3.6,6.18,0.46],[-11.28,-1.53,0.48],[11.4,7.07,0.47],[-3.39,9.47,0.46],[-1.62,-9.35,0.45],[-11.9,1.38,0.51],[-11.56,8.14,0.51],[11.33,3.79,0.52],[12.07,8.69,0.45],[11.39,-7.88,0.47],[-8.14,-4.68,0.55],[7.0,8.83,0.45],[-1.44,-8.57,0.49],[-2.74,3.04,0.47],[-6.33,-6.88,0.45],[9.21,8.82,0.46],[12.17,4.39,0.5],[-6.4,3.99,0.49],[-11.86,2.76,0.49],[-2.54,8.83,0.51],[6.67,-8.94,0.51],[5.14,-3.83,0.46],[-7.04,-9.49,0.55],[-11.11,9.58,0.45],[-3.6,-1.31,0.48]], n: [34,24,12] }, { slot: "arbol", pts: [[11.9,-6.5,0.51],[7.46,-4.35,0.52],[6.33,8.47,0.51],[9.67,-6.78,0.49],[3.67,-9.17,0.46],[-12.07,3.49,0.55],[-4.21,-9.25,0.47],[-7.0,2.94,0.52],[-3.62,-3.19,0.45],[-12.25,8.26,0.45],[-12.18,-8.97,0.52],[-10.86,-9.06,0.55],[-5.26,-8.86,0.52],[-8.12,-1.62,0.47],[-9.0,-4.0,0.55],[-9.69,-4.57,0.52],[11.56,-8.96,0.51],[-11.56,2.12,0.45],[11.31,-5.43,0.54],[-6.36,2.32,0.47],[-11.1,-6.85,0.49],[-11.58,-4.96,0.47],[0.49,2.62,0.45],[11.57,7.9,0.48],[-11.72,6.53,0.55],[12.17,-7.18,0.49],[12.29,7.88,0.47],[-3.56,-3.94,0.46],[-12.18,7.29,0.46],[9.54,-9.36,0.47],[9.69,-3.19,0.49],[-0.14,-9.31,0.46],[-11.76,-5.65,0.51],[-11.29,1.12,0.46],[-3.6,6.18,0.46],[-11.28,-1.53,0.48],[11.4,7.07,0.47],[-3.39,9.47,0.46],[-1.62,-9.35,0.45],[-11.9,1.38,0.51],[-11.56,8.14,0.51],[11.33,3.79,0.52],[12.07,8.69,0.45],[11.39,-7.88,0.47],[-8.14,-4.68,0.55],[7.0,8.83,0.45],[-1.44,-8.57,0.49],[-2.74,3.04,0.47],[-6.33,-6.88,0.45],[9.21,8.82,0.46],[12.17,4.39,0.5],[-6.4,3.99,0.49],[-11.86,2.76,0.49],[-2.54,8.83,0.51],[6.67,-8.94,0.51],[5.14,-3.83,0.46],[-7.04,-9.49,0.55],[-11.11,9.58,0.45],[-3.6,-1.31,0.48]], n: [26,16,8] }],
  });
  // ---------------- el agua cayendo de las cascadas de la imagen: una cinta de agua que corre sobre cada cascada pintada, con espuma abajo
  {
    const FALLS = [[-10.38,-15.27,-8.68,-7.14,0.55],[-11.81,-3.62,-11.02,-2.17,0.4],[-10.43,-0.62,-9.54,1.14,0.37],[-9.3,-1.22,-8.68,0.39,0.32],[-2.83,-4.33,-2.45,-2.8,0.4],[11.61,-4.06,10.83,-2.0,0.45],[-5.84,7.46,-5.57,8.55,0.32]];   // [x arriba, z arriba, x abajo, z abajo, ancho]
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
    for (let i = 0; i < 46; i++) { const x = hash(i, 2) * 60, y = hash(i, 5) * 256, h = 30 + hash(i, 9) * 70, w = 2 + hash(i, 7) * 5; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${0.45 + hash(i, 1) * 0.5})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillRect(x, y - 256, w, h); }
    const c2 = document.createElement("canvas"); c2.width = 4; c2.height = 64; { const q = c2.getContext("2d"), gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#000"); gr.addColorStop(0.12, "#fff"); gr.addColorStop(0.85, "#fff"); gr.addColorStop(1, "#000"); q.fillStyle = gr; q.fillRect(0, 0, 4, 64); }
    const fade = new THREE.CanvasTexture(c2), maps = [], foams = [];
    FALLS.forEach(([ax, az, bx, bz, w], i) => {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      for (const [ww, op, sp, rep] of [[w, 0.85, 1.1, 0.9], [w * 0.55, 0.6, 1.6, 0.7]]) {
        const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, L / rep);
        const m = new THREE.MeshBasicMaterial({ map: t, alphaMap: fade, color: "#e8f8ff", transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
        const p = k.mesh(new THREE.PlaneGeometry(ww, L).rotateX(-Math.PI / 2), m); p.position.set((ax + bx) / 2, -0.026, (az + bz) / 2); p.rotation.y = Math.atan2(dx, dz); p.renderOrder = -7; maps.push([t, sp]);
      }
      const f = k.mesh(new THREE.CircleGeometry(w * 0.9, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })); f.position.set(bx, -0.024, bz); f.scale.z = 0.6; f.renderOrder = -6; foams.push([f, i]);
    });
    k.anim((tt) => { for (const [t, s] of maps) t.offset.y = tt * s; for (const [f, i] of foams) { const s = 1 + Math.sin(tt * 4 + i) * 0.12; f.scale.set(s, 1, 0.6 * s); f.material.opacity = 0.35 + Math.sin(tt * 3 + i * 2) * 0.12; } });
    if (b.HI) k.particles({ count: 50, box: [-13, -7, 0.1, 1.6, -15, -6], color: "#ffffff", size: 1.2, drift: [0.1, 0.15, 0], wobble: 0.4, opacity: 0.16 });
  }
  k.birds([{ sp: "guacamaya", n: 4, c: [0, -2], r: [12, 8], y: 4, speed: 0.28, seed: 2 }, { sp: "tucan", n: 2, c: [3, 2], r: [10, 7], y: 3.2, speed: 0.22, seed: 3 }]);

  return { sky: "linear-gradient(#5f9fd2, #b2d0e2 60%, #e2ecee)", hfn: b.hfn, fitPts: b.fitPts, look: b.look };
}
