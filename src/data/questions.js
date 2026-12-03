// Banco de preguntas. Formato: [pregunta, respuesta correcta, incorrecta1, incorrecta2, incorrecta3]
// Puedes agregar las tuyas al final de cada lista.
const VENEZUELA = [
  ["¿Cuál es la capital de Venezuela?", "Caracas", "Maracaibo", "Valencia", "Barquisimeto"],
  ["¿Quién es conocido como el Libertador?", "Simón Bolívar", "Francisco de Miranda", "José Antonio Páez", "Antonio José de Sucre"],
  ["¿En qué año se firmó el Acta de la Independencia de Venezuela?", "1811", "1821", "1810", "1830"],
  ["¿En qué fecha se celebra la firma del Acta de la Independencia?", "5 de julio", "19 de abril", "24 de junio", "12 de octubre"],
  ["¿Dónde está el Salto Ángel?", "En el Parque Nacional Canaima", "En la Sierra Nevada de Mérida", "En el Parque Henri Pittier", "En Los Roques"],
  ["¿Desde qué tepuy cae el Salto Ángel?", "Auyantepuy", "Roraima", "Kukenán", "Sarisariñama"],
  ["¿Cuál es el río más largo de Venezuela?", "Orinoco", "Caroní", "Apure", "Caura"],
  ["¿En qué estado está el Lago de Maracaibo?", "Zulia", "Falcón", "Lara", "Trujillo"],
  ["¿Cuál es la montaña más alta de Venezuela?", "Pico Bolívar", "Pico Humboldt", "Pico Espejo", "Cerro El Ávila"],
  ["¿En qué estado está el Pico Bolívar?", "Mérida", "Táchira", "Trujillo", "Lara"],
  ["¿Cuál es el árbol nacional de Venezuela?", "Araguaney", "Samán", "Apamate", "Ceiba"],
  ["¿Cuál es el ave nacional de Venezuela?", "Turpial", "Guacamaya", "Cardenalito", "Paraulata"],
  ["¿Cuál es la flor nacional de Venezuela?", "La orquídea", "La rosa", "El girasol", "La cayena"],
  ["¿Cuál es el plato típico de la Navidad venezolana?", "La hallaca", "La arepa", "El tequeño", "La cachapa"],
  ["¿Qué lleva el pabellón criollo?", "Caraotas, arroz, carne mechada y tajadas", "Pollo, papas y ensalada", "Pescado, tostones y arroz", "Pasta, queso y jamón"],
  ["¿Cómo se llama el himno nacional de Venezuela?", "Gloria al Bravo Pueblo", "Alma Llanera", "Venezuela", "Patria Querida"],
  ["¿Cuántas estrellas tiene la bandera de Venezuela?", "8", "7", "6", "9"],
  ["¿En qué fecha fue la Batalla de Carabobo?", "24 de junio de 1821", "5 de julio de 1811", "19 de abril de 1810", "9 de diciembre de 1824"],
  ["¿En qué estado está la Isla de Margarita?", "Nueva Esparta", "Sucre", "Falcón", "Anzoátegui"],
  ["¿En qué estado están los Médanos de Coro?", "Falcón", "Zulia", "Lara", "Carabobo"],
  ["¿Cuántos estados tiene Venezuela (sin contar el Distrito Capital)?", "23", "20", "24", "22"],
  ["¿A quién se le llama el Precursor de la Independencia?", "Francisco de Miranda", "Simón Bolívar", "Andrés Bello", "José Félix Ribas"],
  ["¿A quién se le conoce como el Gran Mariscal de Ayacucho?", "Antonio José de Sucre", "José Antonio Páez", "Rafael Urdaneta", "Santiago Mariño"],
  ["¿En qué ciudad nació Antonio José de Sucre?", "Cumaná", "Caracas", "Barcelona", "Coro"],
  ["¿A quién llamaban el Centauro de los Llanos?", "José Antonio Páez", "Ezequiel Zamora", "Simón Bolívar", "Manuel Piar"],
  ["¿En qué año nació Simón Bolívar?", "1783", "1810", "1799", "1770"],
  ["¿En qué ciudad murió Simón Bolívar?", "Santa Marta", "Caracas", "Bogotá", "Lima"],
  ["¿Cuántos países liberó Simón Bolívar?", "5", "3", "4", "6"],
  ["¿Quién fue maestro de Simón Bolívar?", "Simón Rodríguez", "Francisco de Miranda", "José Antonio Páez", "Rómulo Gallegos"],
  ["¿Quién escribió la novela Doña Bárbara?", "Rómulo Gallegos", "Arturo Uslar Pietri", "Andrés Bello", "Teresa de la Parra"],
  ["¿Qué instrumento venezolano tiene 4 cuerdas?", "El cuatro", "El arpa", "Las maracas", "La bandola"],
  ["¿Cuál es el baile nacional de Venezuela?", "El joropo", "La salsa", "La gaita", "El merengue"],
  ["¿De qué región es típica la gaita?", "Zulia", "Los Andes", "Los Llanos", "Oriente"],
  ["¿Cuál es el deporte más popular de Venezuela?", "El béisbol", "El fútbol", "El baloncesto", "El voleibol"],
  ["¿Quién fue el primer venezolano en el Salón de la Fama del béisbol?", "Luis Aparicio", "Omar Vizquel", "Miguel Cabrera", "Andrés Galarraga"],
  ["¿Cuántas coronas de Miss Universo tiene Venezuela?", "7", "5", "6", "8"],
  ["¿Quién fundó El Sistema de orquestas juveniles de Venezuela?", "José Antonio Abreu", "Gustavo Dudamel", "Aldemaro Romero", "Simón Díaz"],
  ["¿Qué arquitecto diseñó la Ciudad Universitaria de Caracas?", "Carlos Raúl Villanueva", "Fruto Vivas", "Oscar Niemeyer", "Le Corbusier"],
  ["¿Cuál es el nombre indígena del cerro El Ávila?", "Waraira Repano", "Auyantepuy", "Roraima", "Guaraira"],
  ["¿En qué estado está el tepuy Roraima?", "Bolívar", "Amazonas", "Delta Amacuro", "Monagas"],
  ["¿Qué gran represa está en el río Caroní?", "El Guri", "Macagua", "Uribante", "Tocoma"],
  ["¿En qué estado se bailan los Diablos Danzantes de Yare?", "Miranda", "Aragua", "Carabobo", "Lara"],
  ["¿Qué significa el nombre Venezuela?", "Pequeña Venecia", "Tierra de gracia", "Río grande", "Lugar de agua"],
  ["¿Cómo se llama el puente sobre el Lago de Maracaibo?", "General Rafael Urdaneta", "Angostura", "Orinoquia", "Mercedes"],
  ["¿Qué teleférico está en Mérida?", "Mukumbarí", "Warairarepano", "Teleférico de Margarita", "Roraima"],
  ["¿Cómo se llama el segundo himno de Venezuela, típico de los llanos?", "Alma Llanera", "Caballo Viejo", "Moliendo Café", "Venezuela"],
  ["¿Quién compuso la canción Caballo Viejo?", "Simón Díaz", "Pedro Elías Gutiérrez", "Aldemaro Romero", "Reynaldo Armas"],
  ["¿Qué se usa para hacer la arepa?", "Harina de maíz", "Harina de trigo", "Harina de yuca", "Harina de arroz"],
  ["¿Qué es un tequeño?", "Queso envuelto en masa frita", "Una empanada de carne", "Un dulce de coco", "Una arepa rellena"],
  ["¿Cuál es la moneda de Venezuela?", "El bolívar", "El peso", "El sol", "El sucre"],
  ["¿Qué colores tiene la bandera de Venezuela?", "Amarillo, azul y rojo", "Rojo, blanco y azul", "Verde, blanco y rojo", "Amarillo, verde y azul"],
  ["¿Qué ciudad es conocida como la Ciudad de los Caballeros?", "Mérida", "Valencia", "Coro", "Trujillo"],
  ["¿A qué ciudad le cantan como 'la tierra del sol amada'?", "Maracaibo", "Cumaná", "Barquisimeto", "Coro"],
  ["¿Dónde está el archipiélago de Los Roques?", "En el mar Caribe", "En el Lago de Maracaibo", "En el río Orinoco", "En el océano Pacífico"],
  ["¿Qué médico venezolano es conocido como 'el médico de los pobres'?", "José Gregorio Hernández", "Jacinto Convit", "Luis Razetti", "José María Vargas"],
  ["¿Qué científico venezolano creó una vacuna contra la lepra?", "Jacinto Convit", "Humberto Fernández-Morán", "Baruj Benacerraf", "José Gregorio Hernández"],
  ["¿Qué venezolano ganó el Premio Nobel de Medicina en 1980?", "Baruj Benacerraf", "Jacinto Convit", "Rómulo Gallegos", "Andrés Bello"],
  ["¿Qué escribió Andrés Bello en 1847?", "Gramática de la lengua castellana", "Doña Bárbara", "Las lanzas coloradas", "Ifigenia"],
  ["¿Quién escribió Las lanzas coloradas?", "Arturo Uslar Pietri", "Rómulo Gallegos", "Miguel Otero Silva", "Teresa de la Parra"],
  ["¿Qué estado tiene a Ciudad Bolívar como capital?", "Bolívar", "Anzoátegui", "Monagas", "Guárico"],
  ["¿Cómo se llama el famoso parque de Caracas con lagunas, antes llamado Parque del Este?", "Parque Generalísimo Francisco de Miranda", "Parque Los Caobos", "Parque Central", "Parque Henri Pittier"],
  ["¿En qué estado está el Parque Nacional Henri Pittier?", "Aragua", "Carabobo", "Miranda", "Yaracuy"],
  ["¿Qué bebida venezolana se hace con arroz, leche y canela?", "Chicha", "Papelón con limón", "Cocada", "Guarapo"],
  ["¿Qué dulce venezolano se hace con lechosa verde?", "Dulce de lechosa", "Majarete", "Quesillo", "Bienmesabe"],
  ["¿Con qué se prepara el quesillo?", "Huevos, leche condensada y caramelo", "Queso, harina y azúcar", "Coco y maíz", "Arroz y leche"],
  ["¿Qué fruta es la 'parchita'?", "El maracuyá", "La guayaba", "La papaya", "El mango"],
  ["¿Qué es una cachapa?", "Una tortilla de maíz tierno", "Un pan de trigo", "Un tipo de empanada", "Un dulce de plátano"],
];

const GENERAL = [
  ["¿Cuál es el planeta más grande del sistema solar?", "Júpiter", "Saturno", "Neptuno", "Tierra"],
  ["¿Qué planeta es conocido como el planeta rojo?", "Marte", "Venus", "Mercurio", "Júpiter"],
  ["¿Cuál es el planeta más cercano al Sol?", "Mercurio", "Venus", "Marte", "Tierra"],
  ["¿Cuántos planetas tiene el sistema solar?", "8", "9", "7", "10"],
  ["¿Cuál es el océano más grande del mundo?", "Pacífico", "Atlántico", "Índico", "Ártico"],
  ["¿Cuál es el animal terrestre más rápido?", "El guepardo", "El león", "El caballo", "La gacela"],
  ["¿Cuántos huesos tiene el cuerpo humano adulto?", "206", "306", "186", "250"],
  ["¿Cuál es el símbolo químico del oro?", "Au", "Ag", "Or", "Go"],
  ["¿Cuál es el símbolo químico del hierro?", "Fe", "Hi", "Ir", "F"],
  ["¿Cuál es la fórmula del agua?", "H2O", "CO2", "O2", "NaCl"],
  ["¿Quién escribió Don Quijote de la Mancha?", "Miguel de Cervantes", "Lope de Vega", "Federico García Lorca", "Gabriel García Márquez"],
  ["¿Quién escribió Cien años de soledad?", "Gabriel García Márquez", "Mario Vargas Llosa", "Julio Cortázar", "Pablo Neruda"],
  ["¿Quién pintó la Mona Lisa?", "Leonardo da Vinci", "Miguel Ángel", "Rafael", "Pablo Picasso"],
  ["¿Quién pintó el techo de la Capilla Sixtina?", "Miguel Ángel", "Leonardo da Vinci", "Rafael", "Botticelli"],
  ["¿Cuál es el continente más grande?", "Asia", "África", "América", "Europa"],
  ["¿Cuál es el país más grande del mundo?", "Rusia", "Canadá", "China", "Estados Unidos"],
  ["¿Cuál es el río más caudaloso del mundo?", "Amazonas", "Nilo", "Misisipi", "Yangtsé"],
  ["¿Cuál es la montaña más alta del mundo?", "Everest", "K2", "Aconcagua", "Kilimanjaro"],
  ["¿En qué año llegó Cristóbal Colón a América?", "1492", "1500", "1498", "1520"],
  ["¿Cuál es la moneda de Japón?", "El yen", "El yuan", "El won", "El dólar"],
  ["¿Qué gas absorben las plantas para hacer la fotosíntesis?", "Dióxido de carbono", "Oxígeno", "Nitrógeno", "Helio"],
  ["¿Quién fue el primer ser humano en pisar la Luna?", "Neil Armstrong", "Yuri Gagarin", "Buzz Aldrin", "Michael Collins"],
  ["¿En qué año llegó el ser humano a la Luna?", "1969", "1959", "1975", "1981"],
  ["¿Cuántos lados tiene un hexágono?", "6", "5", "7", "8"],
  ["¿Cuántos lados tiene un octágono?", "8", "6", "10", "12"],
  ["¿Cuántas teclas tiene un piano estándar?", "88", "76", "100", "66"],
  ["¿Qué país ganó el Mundial de Fútbol de 2022?", "Argentina", "Francia", "Brasil", "Croacia"],
  ["¿En qué deporte brilló Michael Jordan?", "Baloncesto", "Béisbol", "Fútbol americano", "Tenis"],
  ["¿Cuántas cámaras tiene el corazón humano?", "4", "2", "3", "5"],
  ["¿Cuál es el mamífero más grande del mundo?", "La ballena azul", "El elefante africano", "La jirafa", "El tiburón ballena"],
  ["¿Quién formuló la teoría de la relatividad?", "Albert Einstein", "Isaac Newton", "Galileo Galilei", "Nikola Tesla"],
  ["¿Quién descubrió la penicilina?", "Alexander Fleming", "Louis Pasteur", "Marie Curie", "Robert Koch"],
  ["¿En qué país están las pirámides de Giza?", "Egipto", "México", "Perú", "Irak"],
  ["¿En qué país está Machu Picchu?", "Perú", "Bolivia", "Ecuador", "Chile"],
  ["¿En qué ciudad está la Torre Eiffel?", "París", "Londres", "Roma", "Madrid"],
  ["¿Qué país regaló la Estatua de la Libertad a Estados Unidos?", "Francia", "Inglaterra", "España", "Italia"],
  ["¿Cuántos días tiene un año bisiesto?", "366", "365", "364", "360"],
  ["¿A qué temperatura hierve el agua al nivel del mar?", "100 °C", "90 °C", "120 °C", "80 °C"],
  ["¿Qué metal es líquido a temperatura ambiente?", "Mercurio", "Plomo", "Aluminio", "Estaño"],
  ["¿Cuál es el órgano más grande del cuerpo humano?", "La piel", "El hígado", "El cerebro", "Los pulmones"],
  ["¿Quién escribió Romeo y Julieta?", "William Shakespeare", "Charles Dickens", "Victor Hugo", "Dante Alighieri"],
  ["¿Cuál es el idioma con más hablantes nativos del mundo?", "Chino mandarín", "Inglés", "Español", "Hindi"],
  ["¿Cuáles son los colores primarios tradicionales?", "Rojo, azul y amarillo", "Rojo, verde y azul", "Negro, blanco y gris", "Naranja, verde y morado"],
  ["¿Cuántos minutos tiene un día?", "1440", "1200", "1000", "1600"],
  ["¿Cuál es el país con más habitantes del mundo?", "India", "China", "Estados Unidos", "Indonesia"],
  ["¿Qué instrumento mide la temperatura?", "Termómetro", "Barómetro", "Higrómetro", "Velocímetro"],
  ["¿Cuál es la estrella más cercana a la Tierra?", "El Sol", "Sirio", "Alfa Centauri", "Polaris"],
  ["¿Qué animal es conocido como el rey de la selva?", "El león", "El tigre", "El jaguar", "El gorila"],
  ["¿Cuántas patas tiene una araña?", "8", "6", "10", "12"],
  ["¿Cuántas patas tiene un insecto?", "6", "8", "4", "10"],
  ["¿Qué vitamina nos da el sol?", "Vitamina D", "Vitamina C", "Vitamina A", "Vitamina B12"],
  ["¿Cuál es el desierto cálido más grande del mundo?", "Sahara", "Atacama", "Gobi", "Kalahari"],
  ["¿Qué inventó Johannes Gutenberg?", "La imprenta de tipos móviles", "El telescopio", "La brújula", "El reloj"],
  ["¿Cuántos jugadores tiene un equipo de fútbol en la cancha?", "11", "10", "9", "12"],
  ["¿Cuántos jugadores tiene un equipo de béisbol en el campo?", "9", "11", "10", "8"],
  ["¿Cada cuántos años se celebran los Juegos Olímpicos de verano?", "4", "2", "5", "3"],
  ["¿Cuál es la capital de la antigua Gran Colombia?", "Bogotá", "Caracas", "Quito", "Lima"],
  ["¿Qué parte de la planta absorbe el agua del suelo?", "La raíz", "La hoja", "El tallo", "La flor"],
  ["¿Cuál es el hueso más largo del cuerpo humano?", "El fémur", "La tibia", "El húmero", "La columna"],
  ["¿Qué gas necesitamos respirar para vivir?", "Oxígeno", "Nitrógeno", "Dióxido de carbono", "Hidrógeno"],
  ["¿Cuál es el resultado de 2 elevado a la 10?", "1024", "1000", "512", "2048"],
  ["¿Cuántos centímetros tiene un metro?", "100", "10", "1000", "50"],
  ["¿Cuántos gramos tiene un kilogramo?", "1000", "100", "10", "10000"],
  ["¿Qué país tiene forma de bota?", "Italia", "Grecia", "Portugal", "Chile"],
  ["¿Cuál es el animal más grande que ha existido?", "La ballena azul", "El tiranosaurio", "El mamut", "El megalodón"],
  ["¿Qué científica ganó dos premios Nobel en ciencias distintas?", "Marie Curie", "Rosalind Franklin", "Ada Lovelace", "Jane Goodall"],
];

const CAPITALES = [
  ["Colombia", "Bogotá"], ["Perú", "Lima"], ["Chile", "Santiago"], ["Argentina", "Buenos Aires"], ["Ecuador", "Quito"],
  ["Bolivia", "Sucre"], ["Uruguay", "Montevideo"], ["Paraguay", "Asunción"], ["Brasil", "Brasilia"], ["México", "Ciudad de México"],
  ["Cuba", "La Habana"], ["Panamá", "Ciudad de Panamá"], ["Costa Rica", "San José"], ["Guatemala", "Ciudad de Guatemala"], ["Honduras", "Tegucigalpa"],
  ["Nicaragua", "Managua"], ["El Salvador", "San Salvador"], ["República Dominicana", "Santo Domingo"], ["Puerto Rico", "San Juan"], ["Canadá", "Ottawa"],
  ["Estados Unidos", "Washington D. C."], ["España", "Madrid"], ["Portugal", "Lisboa"], ["Francia", "París"], ["Italia", "Roma"],
  ["Alemania", "Berlín"], ["Reino Unido", "Londres"], ["Irlanda", "Dublín"], ["Países Bajos", "Ámsterdam"], ["Bélgica", "Bruselas"],
  ["Suiza", "Berna"], ["Austria", "Viena"], ["Grecia", "Atenas"], ["Suecia", "Estocolmo"], ["Noruega", "Oslo"],
  ["Dinamarca", "Copenhague"], ["Finlandia", "Helsinki"], ["Polonia", "Varsovia"], ["Rusia", "Moscú"], ["Turquía", "Ankara"],
  ["Egipto", "El Cairo"], ["Marruecos", "Rabat"], ["Nigeria", "Abuya"], ["Kenia", "Nairobi"], ["Sudáfrica", "Pretoria"],
  ["Japón", "Tokio"], ["China", "Pekín"], ["Corea del Sur", "Seúl"], ["India", "Nueva Delhi"], ["Tailandia", "Bangkok"],
  ["Australia", "Canberra"], ["Nueva Zelanda", "Wellington"], ["Arabia Saudita", "Riad"], ["Irán", "Teherán"],
  ["Trinidad y Tobago", "Puerto España"], ["Jamaica", "Kingston"], ["Haití", "Puerto Príncipe"], ["Guyana", "Georgetown"], ["Surinam", "Paramaribo"],
];

const ESTADOS = [
  ["Amazonas", "Puerto Ayacucho"], ["Anzoátegui", "Barcelona"], ["Apure", "San Fernando de Apure"], ["Aragua", "Maracay"],
  ["Barinas", "Barinas"], ["Bolívar", "Ciudad Bolívar"], ["Carabobo", "Valencia"], ["Cojedes", "San Carlos"],
  ["Delta Amacuro", "Tucupita"], ["Falcón", "Coro"], ["Guárico", "San Juan de los Morros"], ["La Guaira", "La Guaira"],
  ["Lara", "Barquisimeto"], ["Mérida", "Mérida"], ["Miranda", "Los Teques"], ["Monagas", "Maturín"],
  ["Nueva Esparta", "La Asunción"], ["Portuguesa", "Guanare"], ["Sucre", "Cumaná"], ["Táchira", "San Cristóbal"],
  ["Trujillo", "Trujillo"], ["Yaracuy", "San Felipe"], ["Zulia", "Maracaibo"],
];

function shuffle(a, rng = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function pickOthers(pool, correct, n, rng) {
  return shuffle(pool.filter((x) => x !== correct), rng).slice(0, n);
}
function build(id, text, correct, wrong, rng) {
  const options = shuffle([correct, ...wrong], rng);
  return { id, text, options, answer: options.indexOf(correct) };
}

const BANK = [
  ...VENEZUELA.map((q, i) => ({ id: "v" + i, q })),
  ...GENERAL.map((q, i) => ({ id: "g" + i, q })),
];

function generated(rng) {
  const kind = Math.floor(rng() * 4);
  if (kind === 0) {
    const [pais, cap] = CAPITALES[Math.floor(rng() * CAPITALES.length)];
    return build("cap:" + pais, `¿Cuál es la capital de ${pais}?`, cap, pickOthers(CAPITALES.map((c) => c[1]), cap, 3, rng), rng);
  }
  if (kind === 1) {
    const [est, cap] = ESTADOS[Math.floor(rng() * ESTADOS.length)];
    return build("est:" + est, `¿Cuál es la capital del estado ${est}?`, cap, pickOthers([...new Set(ESTADOS.map((c) => c[1]))], cap, 3, rng), rng);
  }
  if (kind === 2) {
    const a = 3 + Math.floor(rng() * 10), b = 3 + Math.floor(rng() * 10), r = a * b;
    const wrong = shuffle([r + a, r - b, r + 2, r - 3, r + 10, r - a].filter((x) => x !== r && x > 0), rng).slice(0, 3);
    return build(`mul:${a}x${b}`, `¿Cuánto es ${a} × ${b}?`, String(r), wrong.map(String), rng);
  }
  const a = 12 + Math.floor(rng() * 80), b = 7 + Math.floor(rng() * 60), r = a + b;
  const wrong = shuffle([r + 1, r - 1, r + 10, r - 10, r + 2].filter((x) => x !== r), rng).slice(0, 3);
  return build(`sum:${a}+${b}`, `¿Cuánto es ${a} + ${b}?`, String(r), wrong.map(String), rng);
}

const HKEY = "preguntas_vistas";
function seen() {
  try { return new Set(JSON.parse(localStorage.getItem(HKEY) || "[]")); } catch { return new Set(); }
}
function remember(id) {
  try {
    const s = [...seen(), id].slice(-1500);
    localStorage.setItem(HKEY, JSON.stringify(s));
  } catch {}
}

// Devuelve una pregunta que este teléfono no haya visto antes (si se acaban, vuelve a empezar)
export function nextQuestion(rng = Math.random) {
  const vistos = seen();
  for (let tries = 0; tries < 40; tries++) {
    let q;
    if (rng() < 0.62) {
      const libres = BANK.filter((b) => !vistos.has(b.id));
      if (!libres.length) { try { localStorage.removeItem(HKEY); } catch {} return nextQuestion(rng); }
      const b = libres[Math.floor(rng() * libres.length)];
      q = build(b.id, b.q[0], b.q[1], b.q.slice(2), rng);
    } else q = generated(rng);
    if (!vistos.has(q.id) || tries > 30) { remember(q.id); return q; }
  }
  return generated(rng);
}

export const QUESTION_COUNT = BANK.length;
