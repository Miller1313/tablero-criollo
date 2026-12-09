# Modelos 3D opcionales del tablero de Caracas

Pon aquí archivos **.glb** y anótalos en `modelos.json`. Si una ranura no aparece en
`modelos.json`, el juego usa el modelo hecho por código. Si el archivo falla, también.

Ejemplo de `modelos.json`:

```json
{
  "edificio": "edificio.glb",
  "carro": "carro.glb",
  "barco": "barco.glb",
  "arbol": "arbol.glb"
}
```

## Ranuras disponibles

| Ranura    | Qué reemplaza                         | Cómo se ajusta                 |
|-----------|---------------------------------------|--------------------------------|
| edificio  | Todos los edificios de la ciudad      | por la altura de cada edificio |
| arbol     | Árboles de la ciudad                  | por la altura                  |
| palmera   | Chaguaramos                           | por la altura                  |
| hotel     | Hotel Humboldt (en el Ávila)          | 3.2 de alto                    |
| esfera    | Esfera de Soto                        | 1.45 de alto                   |
| estatua   | Estatua de Bolívar                    | 0.95 de alto                   |
| catedral  | Catedral                              | 1.4 de alto                    |
| ucv       | Edificio de la UCV                    | 0.5 de alto                    |
| barco     | Barco del Parque del Este             | 1.15 de alto                   |
| casa      | Casas de El Hatillo                   | 0.33 de alto                   |

(Los carros se mueven por las calles y siguen siendo de código.)

El modelo se centra solo, se apoya en el suelo y se escala a la medida de la tabla.
Debe mirar hacia +Z (el frente del tablero).

## Para que no se ponga lento el teléfono

- Formato **.glb** (un solo archivo).
- Edificio, árbol o carro: menos de **2.000 triángulos**. Monumentos: menos de **10.000**.
- Texturas de **512×512** o menos (1024 como máximo para monumentos).
- Pocas piezas/materiales por modelo (1 a 3 es ideal: cada pieza es una llamada de dibujo).
- Peso del archivo: ideal menos de 300 KB.

## Dónde conseguir modelos gratis con licencia que permite usarlos en tu juego

- **Kenney** — kenney.nl/assets (City Kit, Car Kit, Nature Kit). Licencia CC0.
- **Quaternius** — quaternius.com (Ultimate Buildings, Cars, Nature). Licencia CC0.
- **Poly Pizza** — poly.pizza. CC0 o CC-BY (si es CC-BY, pon el crédito del autor).
- **Sketchfab** — sketchfab.com, filtro "Downloadable" + licencia CC-BY o CC0, y busca
  "low poly". Descarga en formato glTF/GLB.

Para reducir un modelo pesado: abre en **Blender** → modificador *Decimate* → exporta glTF
(.glb) con compresión Draco desactivada (el juego no trae el decodificador Draco).

## Lista de modelos por ranura (ya en uso)

Una ranura también acepta una **lista** de archivos. A cada copia le toca el modelo de
proporción (alto/ancho) más parecida, alternando para que no se repitan.
`edificio_bajo` (opcional) se usa en la calidad gráfica "bajo".

Ahora mismo los edificios usan el pack **City Kit Commercial de Kenney (CC0)**; su textura
compartida está en `Textures/colormap.png` (no la borres). Licencia en `Kenney-License.txt`.
