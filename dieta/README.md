# MyDiet

Menú semanal y lista de la compra del Mercadona. Es una web sin servidor: los datos se guardan en el navegador.

En familia, comida y cena son las mismas para todos, con la ración de cada uno. Desayunos y meriendas, cada uno los suyos. Lo que alguien marca con «Nunca» o «Poco» no sale cuando come en casa: se aprovecha para los días que come fuera. Entre los demás platos, puntúan más los que gustan a más personas a la vez, sin forzar si no los hay.
- Las cantidades se cuadran por persona y día (`cuadraDia`): energía, proteína y entre un 25 y un 35 % de grasa. Se repite tras cada cambio de plato, y con la compra hecha solo usa lo que hay libre en casa. El redondeo a envases se hace en medio, y lo que no va por envase lo compensa.

- `motor.js`: planificador, raciones, envases, lista y despensa.
- `datos/recetas.js` y `datos/alimentos.js`: recetario y alimentos.
- `datos/ampliacion.js`, `datos/mas-casa.js`, `datos/mas-mundo.js`, `datos/mas-dulce.js` y `datos/mas-aire.js` (airfryer): platos virales, de cocineros y libros, tradicionales, rápidos de casa, versiones ligeras, de robot y del mundo. Cantidades y pasos propios; solo se cita de dónde sale la idea. No entran solos en el menú hasta marcarlos con «Me gusta».
- `datos/caprichos.js`: pizzas y roscas de horno, fritos de bolsa sin freír, caseros y dulces. Entran solos de vez en cuando: uno salado por semana (de viernes noche a domingo) y un dulce de merienda para cada persona, sin repetir en varias semanas. `con` dice lo que lleva dentro un plato preparado, para respetar los «no lo como».
- `cambios.js`: si a alguien no le gusta un acompañante, el plato se queda y entra otro parecido. Decide qué se puede cambiar en cada receta y reescribe el nombre, los pasos y la lista.
- Los gustos preguntan por todos los alimentos de `datos/alimentos.js`, y cada uno se usa en alguna receta. Los que llevan `sabor` (picante, curry, cilantro…) salen de los básicos de cada plato. Los que llevan `temp` son fruta de temporada: solo salen en sus meses y no tienen precio.
- `estacion.js`: qué apetece más en cada época (platos de cuchara o frescos, y frutas y verduras en sus meses). Solo inclina el menú, no prohíbe nada.
- `probar.js`: pantalla para marcar platos y copiar el resultado.
- `nube.js`: la familia en tiempo real con Firebase (Firestore y acceso anónimo). Se activa poniendo el `firebaseConfig` en `nube-config.js`. Las reglas de Firestore están en `herramientas/firestore.rules`. `vendor/firebase.js` es el SDK de Firebase 11.10 empaquetado con esbuild (Apache 2.0), para no depender de otros servidores.
- `datos/catalogo.json`: productos reales con su nota. Se genera con `MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs`. Con `SOLO_NUEVOS=1` solo añade los productos que faltan.
- `arranque.js`: si la página no arranca por mezclar versiones, baja todo de nuevo y recarga.
- `lista.html`: la lista que se envía. Los productos viajan en el propio enlace.
- Pruebas: `node --test dieta/herramientas/*.test.mjs`.

Fotos de platos: 708 platos tienen foto creada con IA a partir de los ingredientes de su receta y recortada con `herramientas/plato.py`. El resto, y los que cambian de ingrediente, muestran sus ingredientes. Fotos de productos: tienda online de Mercadona.

Datos de producto: Mercadona (vía no oficial) y Open Food Facts (ODbL). Tipografía Gabarito (OFL).
