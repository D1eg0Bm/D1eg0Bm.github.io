# MyDiet

Menú semanal y lista de la compra del Mercadona. Es una web sin servidor: los datos se guardan en el navegador.

- `motor.js`: planificador, raciones, envases, lista y despensa.
- `datos/recetas.js` y `datos/alimentos.js`: recetario y alimentos.
- `datos/ampliacion.js`: 149 platos nuevos (virales, de cocineros, tradicionales y del mundo). Cantidades y pasos propios. No entran solos en el menú hasta marcarlos con «Me gusta».
- `probar.js`: pantalla para marcar platos y copiar el resultado.
- `datos/catalogo.json`: productos reales con su nota. Se genera con `MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs`.
- `arranque.js`: si la página no arranca por mezclar versiones, baja todo de nuevo y recarga.
- `lista.html`: la lista que se envía. Los productos viajan en el propio enlace.
- Pruebas: `node --test dieta/herramientas/*.test.mjs`.

Fotos de platos: las de los 207 platos están creadas con IA a partir de los ingredientes de cada receta y recortadas con `herramientas/plato.py`. Si se sustituye un ingrediente, se ven los ingredientes. Fotos de productos: tienda online de Mercadona.

Datos de producto: Mercadona (vía no oficial) y Open Food Facts (ODbL). Tipografía Gabarito (OFL).
