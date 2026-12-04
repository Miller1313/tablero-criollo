# Cocotazo — versión 1.2

Juego de mesa multijugador en línea para Android. Las partidas se juegan en salas privadas con código y se sincronizan en tiempo real con Firebase. El archivo `.apk` lo compila GitHub automáticamente.

## Novedades de la versión 1.2

- **17 tarjetas**: dado ×2, escalera más cercana, libre, dado extra, avanza 3, plomo o plata, pierdes el turno, Armería más cercana y más.
- **Tiempo de saqueo 🦝**: aparece al azar; el jugador de turno elige a quién robarle (booster, puntos, 20$ o todo el dinero). Tormenta con nubes, lluvia, rayos y truenos.
- **Figuras 3D**: 28 figuras (carros, animales, estatuas, edificios); 12 gratis y 16 se compran con monedas 🪙.
- **6 escenarios y 3 distribuciones** de tablero distintas (escaleras, túneles y casillas en otros sitios). La casilla de boosters ahora es la **Armería ⚔️**.
- **Contra la máquina 🤖**: partida solo con bots o bots mezclados con amigos (los maneja el teléfono del anfitrión).
- **Modo torneo 🏆**: 5 partidas seguidas; el que gane más es el campeón y gana 150 monedas.
- **Revancha**, **reacciones con emojis**, **logros**, **premio diario** y **música distinta por escenario**.
- **Chat de voz arreglado**: ya no se pierden las rutas de conexión, se agregó un servidor TURN y el altavoz se activa solo.

## Novedades de la versión 1.1

- Para ganar hay que sacar el número exacto.
- Si una tarjeta, una banana o una pregunta te hace caer al pie de una escalera o en un túnel, puedes usarlos.
- Hay 4 escenarios que cambian al azar en cada partida: Selva de Canaima, Playa de Los Roques, Páramo de Mérida y Llanos de Apure.
- El juego ahora se llama Cocotazo y tiene logo nuevo: un coco con un dado.
- La pantalla de juego quedó más limpia: el dado está en una esquina, los botones flotan sobre el tablero y las decisiones aparecen en ventanas.
- El dado 3D ya no muestra rayas entre sus caras.
- Cuando alguien cae en un remolino, todos ven a qué casilla fue enviado.
- El tablero viene ya dibujado dentro de la app, así que carga al instante.
- Hay chat con mensajes escritos y 15 mensajes rápidos criollos.
- Cada turno dura 20 segundos y cada pregunta 10. Si se acaba el tiempo, el juego juega por ti.
- La pantalla de inicio está animada con el Salto Ángel y tiene sonidos de cascada y pájaros.

## Qué trae esta versión

- **Inicio de sesión:** con usuario y contraseña, o como invitado con solo un nombre.
- **Menú principal:** Jugar, Mi ficha, Récords, Ajustes y Salir.
- **Mi ficha:** 16 fichas para elegir (10 de colores y 6 especiales), o una pintada a mano con pincel. El editor tiene 18 colores más un selector libre, 3 grosores, borrador, cubeta, deshacer y borrar.
- **Récords:** partidas jugadas, ganadas y perdidas, efectividad, puntos, rivales eliminados con coquito, nivel y XP.
- **Ajustes:** sonido, volumen, vibración, zoom automático, efectos y cambio de nombre.
- **Jugar:** crear una sala (genera un código de 5 letras) o unirse con un código. En la sala ves quién está conectado y quién tiene la voz activa.
- **Partida:** incluye todas las reglas del juego:
  - escaleras (se pasan con 4, 5 o 6) y túneles (se pasan pagando);
  - remolino, preguntas, tienda de boosters y apuesta X$;
  - las 9 tarjetas y la regla de los 3 puntos;
  - boosters: 🍌 banana, 🍄 honguito, 🛡️ escudo, ⭐ estrella y 🥥 coquito.
- **Dado 3D gigante:** gira con sonido y lo ven todos los jugadores, sin importar quién lo lance.
- **Zoom automático:** al tirar el dado la cámara se acerca a la ficha y la sigue; luego vuelve a mostrar el tablero. También puedes pellizcar para acercar, arrastrar para moverte o usar los botones ＋ － 🗺️.
- **Efectos y sonidos:** coquito (rayos en la fila y la columna, explosión y temblor), remolino, túnel, escalera, monedas, puntos, tarjetas, preguntas, estrella, escudo, banana, victoria con confeti y más.
- **Chat de voz:** botón 🎙️ en la sala y en la partida.
- **Preguntas:** más de 130 de cultura general y de Venezuela, más miles generadas automáticamente (capitales, estados, cálculos). Cada teléfono recuerda las que ya vio para no repetirlas.

---

## PASO 1 — Configurar Firebase (una sola vez)

1. Entra a <https://console.firebase.google.com> y pulsa **Crear un proyecto**. Ponle de nombre `tablero-criollo` (puedes desactivar Google Analytics).
2. **Authentication** → **Comenzar** → pestaña **Método de acceso**. Activa estos dos métodos:
   - **Correo electrónico/contraseña**
   - **Anónimo** (es el que usan los invitados)
3. **Realtime Database** → **Crear base de datos** → elige una ubicación (por ejemplo, Estados Unidos) → **Comenzar en modo bloqueado**.
4. En **Realtime Database → Reglas**, borra todo, pega el contenido del archivo `database.rules.json` de este proyecto y pulsa **Publicar**.
5. Ve a **Configuración del proyecto** (el engranaje) → **Tus apps** → el ícono **</>** (Web). Ponle un nombre cualquiera y registra la app.
6. Copia los valores de `firebaseConfig` y pégalos en el archivo `src/config.js`. Revisa que `databaseURL` quede lleno; si no aparece, cópialo de la página de Realtime Database.

## PASO 2 — Subir el proyecto a GitHub

1. En <https://github.com/new> crea un repositorio, por ejemplo `tablero-criollo` (puede ser privado).
2. Pulsa **uploading an existing file** y arrastra **todo el contenido** de la carpeta del proyecto, incluida la carpeta `.github`. Pulsa **Commit changes**.
   - Si la carpeta `.github` no se sube al arrastrar, créala a mano: **Add file → Create new file**, escribe como nombre `.github/workflows/build-apk.yml` y pega el contenido de ese archivo.

## PASO 3 — Descargar el APK

1. En el repositorio, entra a la pestaña **Actions**. Verás «Compilar APK» en marcha; tarda unos 5 a 8 minutos.
2. Cuando termine con ✅, ve a **Releases** (columna derecha de la página del repositorio). Ahí está `Cocotazo.apk`.
3. Abre ese enlace desde el teléfono, descarga el archivo e instálalo. Android te pedirá permitir «instalar apps de origen desconocido».

Cada vez que cambies un archivo en GitHub, se compila un APK nuevo automáticamente. Todas las versiones usan la misma firma, así que se instalan encima de la anterior sin desinstalar.

## Probar en la computadora (opcional)

```
npm install
npm run dev
```

Abre la dirección que aparece en pantalla. Si agregas `?local` al final de la dirección, el juego funciona sin Firebase; abre dos pestañas para simular dos jugadores.

## Notas

- **Gmail y Facebook:** ya tienen sus botones, pero se activan en la próxima versión. Dentro de una app Android, Google no permite iniciar sesión con la ventana web y hace falta un complemento nativo.
- **Chat de voz:** el audio va directo de teléfono a teléfono. En la mayoría de las redes WiFi funciona tal cual. Si con datos móviles no conecta, hay que agregar un servidor TURN en `src/config.js` (por ejemplo, la capa gratuita de metered.ca).
- **Tus propias preguntas:** se agregan al final de las listas en `src/data/questions.js`.
