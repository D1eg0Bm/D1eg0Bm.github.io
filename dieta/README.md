# MyDiet

Menú semanal y lista de la compra del Mercadona. Es una web sin servidor: los datos se guardan en el navegador.

- `motor.js`: planificador, raciones, envases, lista y despensa.
- `datos/recetas.js` y `datos/alimentos.js`: recetario y alimentos.
- `datos/catalogo.json`: productos reales con su nota. Se genera con `MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs`.
- `lista.html`: la lista que se envía. Los productos viajan en el propio enlace.
- Pruebas: `node --test dieta/herramientas/motor.test.mjs`.

Fotos de platos: 15 creadas con IA a partir de la receta (lista `IA` en `datos/fotos.js`) y el resto de Wikimedia Commons, con autores y licencias en el mismo archivo. Los platos sin foto muestran sus ingredientes. Fotos de productos: tienda online de Mercadona.

Datos de producto: Mercadona (vía no oficial) y Open Food Facts (ODbL). Tipografía Gabarito (OFL).
