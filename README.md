# La Leyenda de Litai

Búsqueda por León estilo Zelda para el cumpleaños de Litai. HTML, CSS y JavaScript puros, sin servidor ni base de datos.

## Flujo

1. Intro en negro (estilo Breath of the Wild) y arranque de la tableta Sheikah.
2. Santuario 1 (La Vaca Argentina, Plaza Mayor): puzzle **El Sello de Luz**, acertijo, llegada por GPS, preguntas (rib eye, rusa).
3. Santuario 2 (jícamas): puzzle **La Piedra Aullante** (melodía en ocarina), acertijo, llegada, preguntas (letrero, pepino).
4. Santuario 3 (casa, el árbol): puzzle **El Mensaje del Crepúsculo** (cifrado Vigenère, llave MIDNA), que la manda a `/bosque` (**El Bosque Perdido**: seguir la melodía), que le da la palabra **DEKU**. Después acertijo, llegada con el sello del compañero y preguntas (cantera, foto del árbol).
5. Ceremonia de la Trifuerza y revelación de los 3 libros, luego la carta.
6. Misiones secundarias (café, foto juntos, Oráculo) y Mercader (1 rupia = 1 peso). Máximo posible: 500 rupias.

## Sello del compañero

Código `EPONA` (en `config.js`). Sirve para forzar la llegada si el GPS falla y abre herramientas en Configuración (⚙).

## Editar

Casi todo se cambia en `config.js`: textos, coordenadas, respuestas, rupias, tienda, carta, música.

- **Coordenadas de la casa:** `temples[2].coords` está en `null`. Pon `{ lat: ..., lng: ... }` para que se detecte por GPS.
- **Carta:** `letter.paragraphs`.
- **Logo:** `assets/logo.png`.
- **Música:** ver `audio/LEEME.txt`.
- Al cambiar CSS o JS, sube el `?v=` en `index.html` para evitar caché.

## Despliegue

GitHub Pages con `.github/workflows/deploy.yml` (cada push a `main`).
En el repo: Settings > Pages > Source: **GitHub Actions**.

El GPS solo funciona en HTTPS (GitHub Pages ya lo es).

## Probar local

```
python3 -m http.server 8000
```
Abre http://localhost:8000. Para reiniciar: ⚙ > Reiniciar la aventura.
