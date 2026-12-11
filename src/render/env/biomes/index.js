// Registro de escenarios 3D. Cada escenario vive en su propio archivo y se descarga
// solo cuando se juega en él. Para añadir uno nuevo: crear biomes/<id>.js y sumarlo aquí.
export const BIOMES = {
  canaima: () => import("./canaima.js"),
  roques: () => import("./roques.js"),
  medanos: () => import("./medanos.js"),
  andes: () => import("./andes.js"),
  gransabana: () => import("./gransabana.js"),
  morrocoy: () => import("./morrocoy.js"),
  amazonas: () => import("./amazonas.js"),
  caracas: () => import("./caracas.js"),
  caracasfoto: () => import("./caracasfoto.js"),
  choroni: () => import("./choroni.js"),
  medanosfoto: () => import("./medanosfoto.js"),
  paramo: () => import("./paramo.js"),
  tovarfoto: () => import("./tovarfoto.js"),
  canaimafoto: () => import("./canaimafoto.js"),
  avilafoto: () => import("./avilafoto.js"),
  roraimafoto: () => import("./roraimafoto.js"),
  llanosfoto: () => import("./llanosfoto.js"),
  deltafoto: () => import("./deltafoto.js"),
  maracaibofoto: () => import("./maracaibofoto.js"),
  picofoto: () => import("./picofoto.js"),
  coro: () => import("./coro.js"),
  costa: () => import("./costa.js"),
};
// tema del juego -> escenario 3D
export const BIOME_OF = {
  canaima: "canaimafoto", roques: "roques", medanos: "medanosfoto",
  andes: "paramo", pico: "picofoto", tovar: "tovarfoto",
  roraima: "roraimafoto", llanos: "llanosfoto",
  morrocoy: "morrocoy",
  selva: "amazonas", delta: "deltafoto",
  caracas: "caracasfoto", avila: "caracas", teleferico: "avilafoto",
  coro: "coro",
  playa: "choroni", maracaibo: "maracaibofoto",
};
export const biomeOf = (theme) => BIOME_OF[theme] || "canaima";
