# MyDiet

Menú semanal y lista de la compra del Mercadona. Es una web sin servidor: los datos se guardan en el navegador.

En familia, comida y cena son las mismas para todos, con la ración de cada uno. Desayunos y meriendas, cada uno los suyos. Lo que alguien marca con «Nunca» o «Poco» no sale cuando come en casa: se aprovecha para los días que come fuera.

- `motor.js`: planificador, raciones, envases, lista y despensa.
- `datos/recetas.js` y `datos/alimentos.js`: recetario y alimentos.
- `datos/ampliacion.js`: 149 platos nuevos (virales, de cocineros, tradicionales y del mundo). Cantidades y pasos propios. No entran solos en el menú hasta marcarlos con «Me gusta».
- `probar.js`: pantalla para marcar platos y copiar el resultado.
- `nube.js`: la familia en tiempo real con Firebase (Firestore y acceso anónimo). Se activa poniendo el `firebaseConfig` en `nube-config.js`. Las reglas de Firestore están en `herramientas/firestore.rules`. `vendor/firebase.js` es el SDK de Firebase 11.10 empaquetado con esbuild (Apache 2.0), para no depender de otros servidores.
- `datos/catalogo.json`: productos reales con su nota. Se genera con `MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs`.
- `arranque.js`: si la página no arranca por mezclar versiones, baja todo de nuevo y recarga.
- `lista.html`: la lista que se envía. Los productos viajan en el propio enlace.
- Pruebas: `node --test dieta/herramientas/*.test.mjs`.

Fotos de platos: las de los 207 platos están creadas con IA a partir de los ingredientes de cada receta y recortadas con `herramientas/plato.py`. Si se sustituye un ingrediente, se ven los ingredientes. Fotos de productos: tienda online de Mercadona.

Datos de producto: Mercadona (vía no oficial) y Open Food Facts (ODbL). Tipografía Gabarito (OFL).
