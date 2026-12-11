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
  coro: () => import("./coro.js"),
  costa: () => import("./costa.js"),
};
// tema del juego -> escenario 3D
export const BIOME_OF = {
  canaima: "canaima", roques: "roques", medanos: "medanos",
  andes: "andes", pico: "andes", tovar: "andes",
  roraima: "gransabana", llanos: "gransabana",
  morrocoy: "morrocoy",
  selva: "amazonas", delta: "amazonas",
  caracas: "caracasfoto", avila: "caracas", teleferico: "caracas",
  coro: "coro",
  playa: "choroni", maracaibo: "costa",
};
export const biomeOf = (theme) => BIOME_OF[theme] || "canaima";
