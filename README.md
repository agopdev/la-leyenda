# La Leyenda de Litai

Búsqueda por León estilo Zelda para el cumpleaños de Litai. HTML, CSS y JavaScript puros, sin servidor ni base de datos.

## Flujo

1. Intro en negro (estilo Breath of the Wild) y arranque de la tableta Sheikah.
2. Cada santuario: acertijo del lugar, llegada por GPS (o sello del compañero), pergamino por correo con el enlace al minijuego, palabra del sello de vuelta en la tableta, preguntas del guardián.
   - Santuario 1 (La Vaca Argentina, Plaza Mayor): **El Sello de Luz** (`/sello-luz`, palabra FARORE). Preguntas: rib eye, rusa.
   - Santuario 2 (jícamas): **La Piedra Aullante** (`/piedra-aullante`, palabra NAYRU). Pregunta: pepino.
   - Santuario 3 (casa, el árbol): **El Mensaje del Crepúsculo** (`/mensaje-crepusculo`, llave MIDNA), que la manda a `/bosque` (**El Bosque Perdido**), que le manda **DEKU** por correo. Preguntas: cantera, foto del árbol.
3. Ceremonia de la Trifuerza y revelación de los 3 libros, luego la carta (también le llega por correo).
4. Misiones secundarias (café, cerveza, foto juntos, Oráculo) y Mercader (1 rupia = 1 peso). Máximo posible: 500 rupias.
5. Avisos a tu correo: llegada a cada santuario, cada fragmento (con la foto si hay), fotos de misiones secundarias y final.

## Correo (EmailJS)

Copia los valores a `.env` (no se sube al repo):

```
EMAILJS_PUBLIC_KEY=...
EMAILJS_SERVICE_ID=...
EMAILJS_TEMPLATE_ID=...
PLAYER_EMAIL=...
ALERT_EMAIL=...
```

Y los mismos en GitHub > Settings > Secrets and variables > Actions. El deploy genera `secrets.js` con ellos. Ojo: quedan visibles en el JS del sitio publicado.

Plantilla de EmailJS: To Email `{{to_email}}`, Subject `{{subject}}`, Content en modo código `{{{html}}}`, y en Attachments un **Variable Attachment** con parámetro `photo`.

Sin correo configurado, el juego muestra el pergamino directo en la tableta.

## Sello del compañero

Código `EPONA` (en `config.js`). Sirve para forzar la llegada si el GPS falla y abre herramientas en Configuración (⚙).

## Editar

Casi todo se cambia en `config.js`: textos, coordenadas, respuestas, rupias, tienda, carta, música.

- **Coordenadas de la casa:** `temples[2].coords` (Gigante 117, Residencial San Ángel).
- **Carta:** `letter.paragraphs`.
- **Logo:** `assets/logo.png`.
- **Música:** ver `audio/LEEME.txt`.
- Al cambiar CSS o JS, sube el `?v=` en `index.html` para evitar caché.

## Despliegue

GitHub Pages con `.github/workflows/deploy.yml` (cada push a `master`).
En el repo: Settings > Pages > Source: **GitHub Actions**.

El GPS solo funciona en HTTPS (GitHub Pages ya lo es).

## Probar local

```
python3 scripts/write_secrets.py
python3 -m http.server 8000
```
Abre http://localhost:8000. Para reiniciar: ⚙ > Reiniciar la aventura.
