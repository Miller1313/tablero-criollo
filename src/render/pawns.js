import { icon3d, startIcons3d } from "./icons3d.js";
// Fichas: 16 prediseñadas + fichas pintadas a mano (tipo 'custom' con imagen)
export const PAWNS = [
  { id: "rubi", n: "Rubí", c: "#e8283a" },
  { id: "zafiro", n: "Zafiro", c: "#1f6fff" },
  { id: "esmeralda", n: "Esmeralda", c: "#18b04a" },
  { id: "sol", n: "Sol", c: "#ffc414" },
  { id: "mandarina", n: "Mandarina", c: "#ff7a1a" },
  { id: "uva", n: "Uva", c: "#8a3ffc" },
  { id: "chicle", n: "Chicle", c: "#ff5fb7" },
  { id: "turquesa", n: "Turquesa", c: "#12c2c9" },
  { id: "carbon", n: "Carbón", c: "#33333d" },
  { id: "nieve", n: "Nieve", c: "#f1f3f8" },
  { id: "oro", n: "Oro", c: "url(#g-oro)", sp: 1 },
  { id: "plata", n: "Plata", c: "url(#g-plata)", sp: 1 },
  { id: "tricolor", n: "Tricolor", c: "url(#g-tri)", sp: 1 },
  { id: "galaxia", n: "Galaxia", c: "url(#g-gal)", sp: 1 },
  { id: "arcoiris", n: "Arcoíris", c: "url(#g-rain)", sp: 1 },
  { id: "lava", n: "Lava", c: "url(#g-lava)", sp: 1 },
];

// Figuras 3D (carros, animales, estatuas, edificios). price 0 = gratis; las demás se compran con monedas 🪙
export const OBJ3D = [
  { id: "o-carro", n: "Carrito", price: 0 }, { id: "o-coco", n: "Coco", price: 0 }, { id: "o-dado", n: "Dado", price: 0 },
  { id: "o-trompo", n: "Trompo", price: 0 }, { id: "o-arepa", n: "Arepa", price: 0 }, { id: "o-maraca", n: "Maraca", price: 0 },
  { id: "o-tambor", n: "Tambor", price: 50 }, { id: "o-helado", n: "Helado", price: 50 }, { id: "o-robot", n: "Robot", price: 150 },
  { id: "o-cohete", n: "Cohete", price: 200 }, { id: "o-castillo", n: "Castillo", price: 250 }, { id: "o-corona", n: "Corona", price: 400 },
].map((o) => ({ ...o, img: `pawns/${o.id}.png`, c: "#ffd23d" }));
export const FIGS = [...OBJ3D,
  { id: "f-carro", n: "Carro", e: "🚗", c: "#e8283a", price: 0 },
  { id: "f-bus", n: "Autobús", e: "🚌", c: "#ffc414", price: 0 },
  { id: "f-moto", n: "Moto", e: "🛵", c: "#1f6fff", price: 0 },
  { id: "f-tractor", n: "Tractor", e: "🚜", c: "#18b04a", price: 0 },
  { id: "f-leon", n: "León", e: "🦁", c: "#ff7a1a", price: 0 },
  { id: "f-tigre", n: "Tigre", e: "🐯", c: "#ff9a1f", price: 0 },
  { id: "f-rana", n: "Rana", e: "🐸", c: "#2fd15a", price: 0 },
  { id: "f-tortuga", n: "Morrocoy", e: "🐢", c: "#12c2c9", price: 0 },
  { id: "f-loro", n: "Guacamaya", e: "🦜", c: "#8a3ffc", price: 0 },
  { id: "f-mono", n: "Mono", e: "🐒", c: "#8a5a2a", price: 0 },
  { id: "f-pulpo", n: "Pulpo", e: "🐙", c: "#ff5fb7", price: 0 },
  { id: "f-pinguino", n: "Pingüino", e: "🐧", c: "#33333d", price: 0 },
  { id: "f-patrulla", n: "Patrulla", e: "🚓", c: "#1f3f8f", price: 100 },
  { id: "f-formula", n: "Fórmula 1", e: "🏎️", c: "#d21034", price: 150 },
  { id: "f-caiman", n: "Caimán", e: "🐊", c: "#3f8f38", price: 150 },
  { id: "f-perezoso", n: "Perezoso", e: "🦥", c: "#a8825a", price: 150 },
  { id: "f-moai", n: "Moái", e: "🗿", c: "#7a7a72", price: 200 },
  { id: "f-avion", n: "Avión", e: "✈️", c: "#5ab0ff", price: 200 },
  { id: "f-robot", n: "Robot", e: "🤖", c: "#9aa4b2", price: 200 },
  { id: "f-estadio", n: "Estadio", e: "🏟️", c: "#2a9a5a", price: 200 },
  { id: "f-estatua", n: "Estatua", e: "🗽", c: "#3aa89a", price: 250 },
  { id: "f-torre", n: "Torre", e: "🗼", c: "#e0552a", price: 250 },
  { id: "f-cohete", n: "Cohete", e: "🚀", c: "#3b1a8a", price: 250 },
  { id: "f-alien", n: "Marciano", e: "👽", c: "#7cff6b", price: 250 },
  { id: "f-castillo", n: "Castillo", e: "🏰", c: "#b9c2cc", price: 300 },
  { id: "f-trex", n: "T-Rex", e: "🦖", c: "#3f9a3a", price: 300 },
  { id: "f-unicornio", n: "Unicornio", e: "🦄", c: "#ff8ad8", price: 300 },
  { id: "f-dragon", n: "Dragón", e: "🐉", c: "#f6b90c", price: 400 },
];
export const figById = (id) => FIGS.find((f) => f.id === id);
export const isFig = (pawn) => !!(pawn && pawn.id && figById(pawn.id));

// ---- Pedestal premium común a todas las piezas (Fase 3) ----
// Base biselada teñida con el color de la ficha, aro metálico, brillo superior y sombra de contacto.
// Todo en coordenadas locales 100×130 (base centrada en x=50, y≈118) para no cambiar el tamaño funcional.
function pedestal(c, rx = 42, top = 114) {
  const ry = rx * 0.24, h = 8, bot = top + h;
  return `<ellipse cx="50" cy="${bot + 4}" rx="${rx + 6}" ry="${ry + 3}" fill="url(#pwContact)"/>
  <path d="M${50 - rx},${top} L${50 - rx},${bot} A${rx},${ry} 0 0 0 ${50 + rx},${bot} L${50 + rx},${top} Z" fill="${c}"/>
  <path d="M${50 - rx},${top} L${50 - rx},${bot} A${rx},${ry} 0 0 0 ${50 + rx},${bot} L${50 + rx},${top} Z" fill="url(#shadeH)" opacity=".9"/>
  <ellipse cx="50" cy="${top}" rx="${rx}" ry="${ry}" fill="${c}"/>
  <ellipse cx="50" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#pwTop)"/>
  <ellipse cx="50" cy="${top}" rx="${rx - 1.5}" ry="${ry - 1}" fill="none" stroke="url(#pwRim)" stroke-width="3"/>
  <ellipse cx="50" cy="${top}" rx="${rx * 0.72}" ry="${ry * 0.68}" fill="#000" opacity=".16"/>`;
}
// turno activo: haz de luz suave, anillo que gira y pulso (animado por CSS, sin JS por frame)
function activeFx(cy = 120) {
  return `<g class="pw-act"><path class="pw-beam" d="M14,${cy} L36,-40 L64,-40 L86,${cy} Z" fill="url(#pwBeam)"/>
  <ellipse class="pw-pulse" cx="50" cy="${cy}" rx="54" ry="15" fill="#fff2a0" opacity=".55" filter="url(#glow)"/>
  <ellipse class="pw-spin" cx="50" cy="${cy}" rx="52" ry="14" fill="none" stroke="#ffe36a" stroke-width="4" stroke-dasharray="26 14" stroke-linecap="round"/></g>`;
}
export const labelSvg = (label, ty = -30) => label ? `<g transform="translate(50 ${ty})"><rect x="${-14 - label.length * 12}" y="-24" width="${28 + label.length * 24}" height="46" rx="23" fill="#14102e" stroke="#ffe36a" stroke-width="3.5"/><rect x="${-10 - label.length * 12}" y="-20" width="${20 + label.length * 24}" height="16" rx="8" fill="#fff" opacity=".12"/><text x="0" y="10" text-anchor="middle" font-family="Archivo Black" font-size="28" fill="#fff">${label}</text></g>` : "";

// fichas 3D (imágenes renderizadas en 3D) sobre su pedestal
function sprite3d(src, x, y, s, opts = {}) {
  return `<g transform="translate(${x - 50 * s} ${y - 128 * s}) scale(${s})">
  ${opts.active ? activeFx(121) : ""}${pedestal(opts.c || "#ffd23d", 40, 117)}
  <image href="${src}" x="-2" y="-6" width="104" height="130" preserveAspectRatio="xMidYMax meet"/>
  ${labelSvg(opts.label)}
</g>`;
}
function figure(f, x, y, s, opts = {}) {
  if (f.img) return sprite3d(f.img, x, y, s, { ...opts, c: f.c });
  return `<g transform="translate(${x - 50 * s} ${y - 128 * s}) scale(${s})">
  ${opts.active ? activeFx(118) : ""}${pedestal(f.c, 46, 112)}
  <text x="50" y="101" text-anchor="middle" font-size="80" font-family="Noto Color Emoji">${f.e}</text>
  ${labelSvg(opts.label)}
</g>`;
}

export const PAWN_DEFS = `
<linearGradient id="shadeH" x1="0" x2="1" y1="0" y2="0">
  <stop offset="0" stop-color="#000" stop-opacity=".55"/>
  <stop offset=".28" stop-color="#000" stop-opacity="0"/>
  <stop offset=".42" stop-color="#fff" stop-opacity=".55"/>
  <stop offset=".55" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity=".6"/>
</linearGradient>
<radialGradient id="shadeR" cx=".5" cy=".5" r=".55" fx=".33" fy=".28">
  <stop offset="0" stop-color="#fff" stop-opacity=".85"/>
  <stop offset=".25" stop-color="#fff" stop-opacity=".15"/>
  <stop offset=".6" stop-color="#000" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity=".55"/>
</radialGradient>
<linearGradient id="g-oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a1"/><stop offset=".45" stop-color="#f6b90c"/><stop offset="1" stop-color="#9a6200"/></linearGradient>
<linearGradient id="g-plata" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b9c2cc"/><stop offset="1" stop-color="#5b6470"/></linearGradient>
<linearGradient id="g-tri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcc00"/><stop offset=".36" stop-color="#ffcc00"/><stop offset=".36" stop-color="#0038a8"/><stop offset=".66" stop-color="#0038a8"/><stop offset=".66" stop-color="#d21034"/><stop offset="1" stop-color="#d21034"/></linearGradient>
<radialGradient id="g-gal" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#b061ff"/><stop offset=".45" stop-color="#3b1a8a"/><stop offset="1" stop-color="#0a0424"/></radialGradient>
<linearGradient id="g-rain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".2" stop-color="#ff9a1f"/><stop offset=".4" stop-color="#ffe01f"/><stop offset=".6" stop-color="#2fd15a"/><stop offset=".8" stop-color="#2f8cff"/><stop offset="1" stop-color="#8f3bff"/></linearGradient>
<linearGradient id="g-lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23d"/><stop offset=".4" stop-color="#ff5a00"/><stop offset=".8" stop-color="#b31200"/><stop offset="1" stop-color="#4a0700"/></linearGradient>
<linearGradient id="pwRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#d9b25a"/><stop offset=".6" stop-color="#fff1b8"/><stop offset="1" stop-color="#7a5418"/></linearGradient>
<radialGradient id="pwTop" cx=".38" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
<radialGradient id="pwContact" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".7" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="pwBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3a0" stop-opacity=".55"/><stop offset=".6" stop-color="#fff3a0" stop-opacity=".12"/><stop offset="1" stop-color="#fff3a0" stop-opacity="0"/></linearGradient>
<filter id="drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="dropS" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
`;

function pawnPreset(p, x, y, s, opts = {}) {
  const f = p.c;
  let extra = "";
  if (p.id === "galaxia") {
    const st = [[40, 30], [58, 40], [46, 80], [56, 96], [36, 100], [64, 108], [50, 66], [30, 24]];
    extra = st.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1.8" fill="#fff"/>`).join("");
  }
  if (p.id === "tricolor") {
    extra = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const a = Math.PI * (0.15 + i * 0.1), cx = 50 - Math.cos(a) * 15, cy = 88 - Math.sin(a) * 6;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.6" fill="#fff"/>`;
    }).join("");
  }
  if (p.id === "lava") {
    extra = `<path d="M38 90 l6 -8 l-2 -6 l7 -7 M60 100 l-5 -9 l4 -6" stroke="#5a0a00" stroke-width="1.6" fill="none" opacity=".7"/>`;
  }
  const ring = opts.active
    ? `<ellipse cx="50" cy="122" rx="56" ry="17" fill="#fff6a0" opacity=".9" filter="url(#glow)"/><ellipse cx="50" cy="122" rx="48" ry="13" fill="none" stroke="#fff27a" stroke-width="4"/>`
    : "";
  return `<g transform="translate(${x - 50 * s} ${y - 128 * s}) scale(${s})">
  ${ring}
  <ellipse cx="50" cy="128" rx="40" ry="9" fill="#000" opacity=".38"/>
  <path d="M10,112 C10,103 90,103 90,112 L90,119 C90,129 10,129 10,119 Z" fill="${f}"/>
  <path d="M10,112 C10,103 90,103 90,112 L90,119 C90,129 10,129 10,119 Z" fill="url(#shadeH)"/>
  <ellipse cx="50" cy="111" rx="40" ry="9" fill="${f}"/>
  <ellipse cx="50" cy="111" rx="40" ry="9" fill="#fff" opacity=".18"/>
  <path d="M20,110 C30,92 37,74 39,56 L61,56 C63,74 70,92 80,110 C68,118 32,118 20,110 Z" fill="${f}"/>
  <path d="M20,110 C30,92 37,74 39,56 L61,56 C63,74 70,92 80,110 C68,118 32,118 20,110 Z" fill="url(#shadeH)"/>
  ${extra}
  <ellipse cx="50" cy="56" rx="19" ry="6.5" fill="${f}"/>
  <ellipse cx="50" cy="56" rx="19" ry="6.5" fill="url(#shadeH)"/>
  <circle cx="50" cy="34" r="23" fill="${f}"/>
  <circle cx="50" cy="34" r="23" fill="url(#shadeR)"/>
  <ellipse cx="41" cy="25" rx="7" ry="4.5" fill="#fff" opacity=".75" transform="rotate(-25 41 25)"/>
  ${opts.label ? `<g transform="translate(50 -24)"><rect x="${-14 - opts.label.length * 12}" y="-24" width="${28 + opts.label.length * 24}" height="46" rx="23" fill="#1b1040" stroke="#fff" stroke-width="4"/><text x="0" y="10" text-anchor="middle" font-family="Archivo Black" font-size="28" fill="#fff">${opts.label}</text></g>` : ""}
</g>`;
}

export function diceSvg(cx, cy, s, top = 5, left = 3, right = 2) {
  const k = 0.87;
  const PIPS = {
    1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]],
    4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]],
    6: [[.27, .22], [.73, .22], [.27, .5], [.73, .5], [.27, .78], [.73, .78]],
  };
  const face = (m, fill, n, pc) => `<g transform="matrix(${m.join(" ")})"><rect x="0" y="0" width="1" height="1" rx=".16" fill="${fill}"/>${PIPS[n].map(([u, v]) => `<circle cx="${u}" cy="${v}" r=".095" fill="${pc}"/>`).join("")}</g>`;
  const D = [-k * s, -0.5 * s];
  return `<g transform="translate(${cx} ${cy})" filter="url(#drop)">
  ${face([k * s, -0.5 * s, k * s, 0.5 * s, D[0], D[1]], "#ffffff", top, "#e8283a")}
  ${face([k * s, 0.5 * s, 0, s, D[0], D[1]], "#e3e4ee", left, "#1b1040")}
  ${face([k * s, -0.5 * s, 0, s, 0, 0], "#c7c9d8", right, "#1b1040")}
</g>`;
}


// Silueta de la ficha (para recortar las fichas pintadas)
export const PAWN_SHAPES = `
  <path d="M10,112 C10,103 90,103 90,112 L90,119 C90,129 10,129 10,119 Z"/>
  <path d="M20,110 C30,92 37,74 39,56 L61,56 C63,74 70,92 80,110 C68,118 32,118 20,110 Z"/>
  <ellipse cx="50" cy="56" rx="19" ry="6.5"/>
  <circle cx="50" cy="34" r="23"/>`;

let clipSeq = 0;
function pawnCustom(img, x, y, s, opts = {}) {
  const id = "pc" + (++clipSeq);
  return `<g transform="translate(${x - 50 * s} ${y - 128 * s}) scale(${s})">
  ${opts.active ? activeFx(122) : ""}
  <defs><clipPath id="${id}">${PAWN_SHAPES}</clipPath></defs>
  <ellipse cx="50" cy="130" rx="46" ry="11" fill="url(#pwContact)"/>
  <ellipse cx="50" cy="121" rx="44" ry="10.5" fill="none" stroke="url(#pwRim)" stroke-width="3"/>
  <g clip-path="url(#${id})">
    <rect x="0" y="0" width="100" height="132" fill="#ddd"/>
    <image href="${img}" x="0" y="0" width="100" height="132" preserveAspectRatio="none"/>
  </g>
  <path d="M10,112 C10,103 90,103 90,112 L90,119 C90,129 10,129 10,119 Z" fill="url(#shadeH)"/>
  <path d="M20,110 C30,92 37,74 39,56 L61,56 C63,74 70,92 80,110 C68,118 32,118 20,110 Z" fill="url(#shadeH)"/>
  <ellipse cx="50" cy="56" rx="19" ry="6.5" fill="url(#shadeH)"/>
  <circle cx="50" cy="34" r="23" fill="url(#shadeR)"/>
  <ellipse cx="41" cy="25" rx="7" ry="4.5" fill="#fff" opacity=".6" transform="rotate(-25 41 25)"/>
  ${labelSvg(opts.label, -24)}
</g>`;
}

export function pawnById(id) {
  return PAWNS.find((p) => p.id === id) || PAWNS[0];
}

// pawn: {id} o {id:'custom', img}
export function pawnSvg(pawn, x, y, s = 1, opts = {}) {
  if (pawn && (pawn.id === "chico" || pawn.id === "chica")) return figure({ e: pawn.id === "chica" ? "🧍‍♀️" : "🧍‍♂️", c: "#2a2a30" }, x, y, s, opts); // respaldo 2D sin WebGL
  if (pawn && pawn.id === "custom" && pawn.img) return pawnCustom(pawn.img, x, y, s, opts);
  const f = pawn && figById(pawn.id);
  if (f) return figure(f, x, y, s, opts);
  const pr = pawnById(pawn && pawn.id);
  return sprite3d(`pawns/p-${pr.id}.png`, x, y, s, { ...opts, c: pr.c });
}

// Ficha suelta como <svg> completo (para menús)
// En menús: el modelo 3D renderizado de la ficha; mientras se prepara (o sin WebGL) el dibujo de siempre.
// clave del ícono de un personaje humano (incluye su ropa y accesorios)
export const CH_DEF = { chico: { skin: 1, hair: "corto", hairC: 0, hat: "gorra", glasses: "", top: "franela", tc: 1, bottom: "pantalon", bc: 5, shoes: "gomas", sc: 4, acc: "" }, chica: { skin: 1, hair: "cola", hairC: 1, hat: "", glasses: "sol", top: "tropical", tc: 0, bottom: "short", bc: 1, shoes: "sandalias", sc: 3, acc: "collar" } };
export const charIconKey = (pawn) => "h:" + pawn.id + ":" + JSON.stringify({ ...CH_DEF[pawn.id], ...(pawn.look || {}) });
export function pawnIcon(pawn, w = 60, h = 78) {
  const svg = `<svg width="${w}" height="${h}" viewBox="-4 -6 108 142"><defs>${PAWN_DEFS}</defs>${pawnSvg(pawn, 50, 130, 1)}</svg>`;
  if (pawn && pawn.id === "custom") return svg; // la ficha pintada a mano se muestra tal como la dibujó el jugador
  startIcons3d();
  const id = pawn && (pawn.id === "chico" || pawn.id === "chica") ? charIconKey(pawn) : (pawn && pawn.id) || "rubi", url = icon3d(id);
  return `<span class="pwi" data-i3="${id}" style="display:inline-block;width:${w}px;height:${h}px;line-height:0">${url ? `<img src="${url}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">` : svg}</span>`;
}
