# Imágenes de platos con IA

15 hechas (ver `IA` en `datos/fotos.js`). Faltan 43, en 8 imágenes. Formato 4:3, una generación cada vez.

Tras generar: poner cada imagen en una página de 2336×1760, exportar en JPG, recortar con
`python3 herramientas/plato.py lista.json` (entradas `["archivo.jpg", x, y, radio, "id"]`, medidas sobre una vista de 750 px de ancho),
revisar cada plato contra su receta, añadir los id a `IA`, quitar su línea de Wikimedia y subir el número de las cachés en `sw.js`.

## Texto base

Realistic editorial food photograph, straight top-down view, of six separate round matte white ceramic plates or bowls arranged in a perfect grid of 3 columns and 2 rows, all the same size, evenly spaced with empty margins, none touching or cropped, on one plain seamless very light warm grey surface. Soft natural daylight from the left, gentle shadows, true-to-life colors, sharp focus. No cutlery, no napkins, no text, no other objects.

Orden: fila de arriba de izquierda a derecha y luego la de abajo.

## 1
- cerdo-champinon: sliced pork loin in creamy mushroom sauce with browned mushrooms, plain brown rice
- berenjena-rellena: two baked aubergine halves stuffed with minced beef, rice and tomato, golden melted mozzarella
- chili: beef chili with red kidney beans, tomato and red pepper, plain brown rice
- salmon-horno: baked salmon fillet with lemon slices, thin roasted potato slices, green asparagus
- bol-salmon: bowl of quinoa with seared salmon, avocado slices, cucumber slices, carrot ribbons
- merluza-verde: hake loins in green parsley sauce with green peas and thick boiled potato slices
## 2
- merluza-cuscus: pan-seared hake fillet on couscous with small diced zucchini and red pepper, lemon wedge
- lubina-panadera: baked sea bass fillet on thin roasted potato slices with onion, green pepper, sliced garlic
- bacalao-tomate: cod fillet in tomato sauce with red pepper strips, slice of wholemeal bread
- sardinas-ensalada: grilled whole sardines, tomato, lettuce and onion salad, wholemeal toast
- gambas-espagueti: spaghetti with garlic shrimp, sliced garlic, zucchini ribbons
- gambas-arroz: Spanish rice with shrimp, green beans, red pepper
## 3
- macarrones-atun: wholemeal macaroni with tomato sauce, tuna flakes, green pepper, grated parmesan
- ensalada-pasta: cold pasta salad with tuna, mozzarella, cherry tomatoes, cucumber, lettuce
- lentejas: bowl of Spanish brown lentil stew with potato, carrot, leek and small ham pieces
- ensalada-lentejas: lentil salad with feta, red pepper, cucumber, cherry tomatoes, red onion
- garbanzos-espinacas: chickpeas with spinach in light tomato sauce, two fried eggs on top
- garbanzos-atun: chickpea salad with tuna, diced tomato, green pepper, cucumber, onion
## 4
- alubias-calabaza: bowl of white beans with diced pumpkin, turkey cubes, carrot, leek
- tortilla-patata: thick round Spanish potato omelette wedge, lettuce and tomato salad
- tortilla-champinon: creamy scrambled eggs with mushrooms and shrimp on wholemeal toast
- huevos-tomate: bowl of eggs baked in tomato and red pepper sauce, crumbled feta, wholemeal bread
- pizza-tortilla: thin crispy tortilla pizza with tomato, cooked turkey ham, mushrooms, mozzarella, green leaves
- cuscus-feta: couscous with roasted zucchini, aubergine and red pepper cubes, chickpeas, feta
## 5
- tofu-wok: crispy golden tofu cubes with broccoli, red pepper and carrot, plain brown rice
- crema-calabacin: bowl of pale green zucchini cream soup, chopped boiled egg, serrano ham, small toast
- prep-lentejas: bowl of brown lentil stew, on the side of the same plate a small lettuce, tomato and white fresh cheese salad
- prep-tortilla: Spanish potato omelette wedge, lettuce, tomato and tuna salad
- prep-pollo: roast chicken pieces, potato chunks, lettuce and tomato salad
- prep-gazpacho: small bowl of red gazpacho on a plate next to a toast with tomato, tuna and sliced boiled egg
## 6
- prep-crema: small bowl of vegetable cream soup on a plate next to a plain folded French omelette, wholemeal bread, fresh white cheese
- d-avena: bowl of creamy oat porridge with banana slices and walnuts
- d-tostada-jamon: two wholemeal toasts with grated tomato, olive oil and serrano ham, two peeled mandarins
- d-tostada-huevo: two wholemeal toasts with mashed avocado and fried eggs, orange slices
- d-griego: bowl of Greek yogurt with raw oats, blueberries, walnuts
- d-batido: bowl of smooth white quark with raw oats, sliced strawberries, almonds
## 7
- d-pavo: two wholemeal toasts with fresh white cheese and turkey slices, kiwi slices
- m-yogur: bowl of plain yogurt with apple chunks and walnuts
- m-batido: bowl of smooth white quark with banana slices and a swirl of peanut butter
- m-bocadillo: wholemeal baguette sandwich with turkey slices and tomato
- m-hummus: small bowl of hummus on a plate with carrot sticks and wholemeal bread
- m-fruta: sliced pear, almonds, two squares of dark chocolate
## 8
- m-licuado: (una sola imagen) glass of pale banana, milk and oat smoothie seen from above, centred on one small white plate, a few oat flakes
