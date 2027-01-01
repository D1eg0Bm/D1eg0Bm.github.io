# MyDiet

Menú semanal y lista de la compra del Mercadona. Es una web sin servidor: los datos se guardan en el navegador.

En familia, comida y cena son las mismas para todos, con la ración de cada uno. Desayunos y meriendas, cada uno los suyos. Lo que alguien marca con «Nunca» o «Poco» no sale cuando come en casa: se aprovecha para los días que come fuera. Entre los demás platos, puntúan más los que gustan a más personas a la vez, sin forzar si no los hay.
- Las cantidades se cuadran por persona y día (`cuadraDia`): energía, proteína y entre un 25 y un 35 % de grasa. Se repite tras cada cambio de plato, y con la compra hecha solo usa lo que hay libre en casa. El redondeo a envases se hace en medio, y lo que no va por envase lo compensa.

- `motor.js`: planificador, raciones, envases, lista y despensa.
- `nutricion.js`: calorías y macros de cada persona, tendencia del peso y gasto medido. `contador.js`: el diario de lo comido. `pcontador.js`: sus pantallas. `datos/fuera.js`: comida y bebida de bar y restaurante.
- `progreso.js`, `pprogreso.js`, `graficas.js`, `nutrientes.js` y `privado.js`: la pestaña Progreso. Las fotos, las medidas, los pasos y el ciclo solo están en el móvil (`privado.js`). `datos/micros.js` sale de la tabla del USDA con `herramientas/micros.mjs`.
- `datos/recetas.js` y `datos/alimentos.js`: recetario y alimentos.
- `datos/ampliacion.js`, `datos/mas-casa.js`, `datos/mas-mundo.js`, `datos/mas-dulce.js` y `datos/mas-aire.js` (airfryer): platos virales, de cocineros y libros, tradicionales, rápidos de casa, versiones ligeras, de robot y del mundo. Cantidades y pasos propios; solo se cita de dónde sale la idea. Sin marcar, entran dos o tres por semana si encajan con los gustos de todos (`porEstrenar`); los marcados con «Me gusta» entran como uno más. Lo que salió en las últimas seis semanas cuesta más que se repita (`HACE`).
- `datos/caprichos.js`: pizzas y roscas de horno, fritos de bolsa sin freír, caseros y dulces. Entran solos de vez en cuando: uno salado por semana (de viernes noche a domingo) y un dulce de merienda para cada persona, sin repetir en varias semanas. `con` dice lo que lleva dentro un plato preparado, para respetar los «no lo como». Salen enteros y se compensan aligerando lo demás (`compensa` en `motor.js`).
- `cambios.js`: si a alguien no le gusta un acompañante, el plato se queda y entra otro parecido. Decide qué se puede cambiar en cada receta y reescribe el nombre, los pasos y la lista.
- Los gustos preguntan por todos los alimentos de `datos/alimentos.js`, y cada uno se usa en alguna receta. Los que llevan `sabor` (picante, curry, cilantro…) salen de los básicos de cada plato. Los que llevan `temp` son fruta de temporada: solo salen en sus meses y no tienen precio.
- `estacion.js`: qué apetece más en cada época (platos de cuchara o frescos, y frutas y verduras en sus meses). Solo inclina el menú, no prohíbe nada.
- `calculo.js`: los cálculos largos, en un hilo aparte para que la pantalla no se pare. Si no se puede, se hacen en la página.
- `probar.js`: pantalla para marcar platos y copiar el resultado.
- `nube.js`: la familia en tiempo real con Firebase (Firestore y acceso anónimo). Se activa poniendo el `firebaseConfig` en `nube-config.js`. La despensa y la lista se guardan cosa a cosa (`lotes`, `cosas`), no como listas: así dos móviles no se pisan. Lo de cada día (descontar lo comido) espera a tener lo último de la familia. Cada semana lleva una `huella` de para qué platos y personas se calcularon las cantidades: si llegan mezclados dos cambios a la vez, no coincide y se recalcula. Las reglas de Firestore están en `herramientas/firestore.rules`. `vendor/firebase.js` es el SDK de Firebase 11.10 empaquetado con esbuild (Apache 2.0), para no depender de otros servidores.
- `datos/catalogo.json`: productos reales con su nota. Se genera con `MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs`. Con `SOLO_NUEVOS=1` solo añade los productos que faltan.
- Precios: `herramientas/precios.mjs` los pone al día y `.github/workflows/precios.yml` lo lanza cada sábado. `herramientas/precios-zona.json` guarda lo que en la tienda por defecto cuesta distinto que en la zona del catálogo. También mira qué ha dejado de venderse: si un producto falta dos semanas seguidas en varias ciudades, pasa a `fuera` en `datos/tienda.json` y la app avisa; `herramientas/faltan.json` lleva la cuenta.
- Versiones: `sw.js` lleva la huella de cada archivo. **Después de cambiar cualquier cosa hay que lanzar `node herramientas/version.mjs`**; si no, los móviles siguen con lo anterior (hay una prueba que lo comprueba). La app abre siempre con la copia guardada y la nueva entra entera, al salir de la app o al abrirla.
- `tema.js`: modo claro, oscuro o el del móvil. Se elige en Perfil y se guarda solo en ese móvil.
- `arranque.js`: si la página no arranca por mezclar versiones, baja todo de nuevo y recarga.
- `lista.html`: la lista que se envía. Los productos viajan en el propio enlace.
- Pruebas: `node --test dieta/herramientas/*.test.mjs`.

Fotos de platos: 708 platos tienen foto creada con IA a partir de los ingredientes de su receta y recortada con `herramientas/plato.py`. Los que no tienen foto muestran sus ingredientes.

Acompañantes que no gustan (`datos/acompana.js`): si va **a un lado del plato**, se cambia y encima de la foto se pone una capa transparente de `fotos/capas/<plato>-<lo que había>-<lo que entra>.webp`; si va **dentro** (guiso, relleno, salsa), no se cambia y el plato no sale; si **apenas se nota** (un sofrito), se cambia y la foto sigue igual. Los pocos que no quedaban naturales enseñan los ingredientes. Entra el mejor de todos los que encajan (crudo por crudo, cocinado por cocinado, hidrato por hidrato, fruta por fruta): `encaje` en `cambios.js` mira con qué va bien cada cosa (`PEGA`) y cuánto mueve las calorías, y `arreglo` en `motor.js` suma los gustos de los que comen, la época y lo que hay en casa. Se genera todo en `herramientas/acompanantes/`: `marcas.txt` dice qué hay en cada foto y dónde (`nº alimento x,y x,y…`; `^` va sobre una base, `E:hoja+encima` es una ensalada, `~` no se nota, `?` sin montaje, `!` zona que no se toca; lo que no se nombra va dentro), `capas.py` monta las fotos con las pilas de comida de `pilas/` y `datos.py` escribe los datos. Un plato nuevo se añade al final de `platos.json`.
 Fotos de productos: tienda online de Mercadona.

Datos de producto: Mercadona (vía no oficial) y Open Food Facts (ODbL). Tipografía Instrument Sans (OFL).
