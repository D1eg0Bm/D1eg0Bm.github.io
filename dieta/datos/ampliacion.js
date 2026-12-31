// Ampliación del recetario: virales, cocineros, tradicionales y del mundo.
// Los pasos y las cantidades son propios. «De dónde viene» cita la idea del plato, no copia la receta.
// N(origen, de dónde viene, …lo mismo que en recetas.js)
export const ORIGENES = { P: 'Caprichos', A: 'Airfryer', V: 'Virales', K: 'Cocineros y libros', T: 'Tradicionales', H: 'Rápidas de casa', L: 'Versiones ligeras', X: 'Con robot', W: 'Del mundo' };
export default R => {
  const N = (o, u, id, nombre, m, estilo, min, ing, pasos, extra) => ({ ...R(id, nombre, m, estilo, min, ing, pasos, extra), o, u });
  return [
  // ——— Virales de TikTok, Instagram y Reels
  N('V', 'Pasta de feta al horno, el gran viral de TikTok', 'v-feta-pasta', 'Pasta con feta y cherrys al horno', 'CN', 'F D', 40, 'pasta:80:c feta:60 cherry:250 pollo:110:p ajo:6 aove:8', [
    'Calienta el horno a 200 °C. Pon los cherrys en una fuente con el ajo, el aceite y {feta} en el centro. Hornea hasta que los tomates revienten. [[28]]',
    'Mientras, cuece {pasta}. Guarda medio vaso del agua. [[10]]',
    'Dora {pollo} en dados con sal y orégano. [[6]]',
    'Aplasta el queso y los tomates con un tenedor, añade la pasta, el pollo y un chorro del agua, y mezcla hasta que quede cremoso.'], { basicos: 'orégano' }),
  N('V', 'El bol de salmón de Emily Mariko en TikTok', 'v-bol-mariko', 'Bol de arroz con salmón desmigado y aguacate', 'CN', 'F', 25, 'salmon:140:p arroz:70:c aguacate:75 pepino:120 soja:12 yogur:30', [
    'Cuece {arroz}. [[16]]',
    'Hornea o haz en la sartén {salmon} con sal. [[8]]',
    'Desmiga el salmón sobre el arroz y mézclalo con {soja} y el yogur batido con una pizca de pimentón picante.',
    'Sirve con el aguacate y el pepino en láminas.'], { basicos: 'pimentón picante' }),
  N('V', '«Marry me chicken», viral en TikTok', 'v-marry-me', 'Pollo cremoso con tomate seco', 'CN', 'D', 30, 'pollo:170:p pasta:65:c tomateseco:25 nata:50 parmesano:15 ajo:5 espinaca:80 aove:4', [
    'Cuece {pasta}. [[10]]',
    'Salpimienta {pollo} en filetes, dóralo por los dos lados con el aceite y resérvalo. [[8]]',
    'En la misma sartén sofríe el ajo y {tomateseco} en tiras. Añade {nata}, el queso rallado y orégano. [[3]]',
    'Echa las espinacas y el pollo, y deja que la salsa espese. [[4]]',
    'Sirve con la pasta.'], { basicos: 'orégano' }),
  N('V', 'Smash tacos, virales en TikTok', 'v-smash-tacos', 'Smash tacos de ternera', 'CN', 'R D', 15, 'picada:140:p tortillas:80:c fundir:25 lechuga:60 tomate:100 cebolla:30 yogur:40', [
    'Mezcla el yogur con mostaza y pepinillo picado para hacer la salsa.',
    'Reparte {picada} sobre {tortillas} y aplástala hasta que quede muy fina. Salpimienta.',
    'Pon las tortillas en la sartén muy caliente con la carne hacia abajo. [[3]]',
    'Dales la vuelta, reparte el queso y espera a que se funda. [[2]]',
    'Añade la lechuga, el tomate, la cebolla y la salsa, y dobla.'], { basicos: 'mostaza, pepinillos' }),
  N('V', 'Bol de hamburguesa, muy popular en redes', 'v-bol-burger', 'Bol de hamburguesa con patatas asadas', 'CN', 'F', 35, 'picada:140:p patata:260:c lechuga:120 tomate:120 cebolla:40 fundir:15 yogur:50 aove:4', [
    'Corta {patata} en dados, mézclala con el aceite y pimentón, y ásala a 210 °C. [[28]]',
    'Dora {picada} con la cebolla, sal y pimienta. [[7]]',
    'Mezcla el yogur con mostaza y pepinillo picado.',
    'Monta el bol con la lechuga, el tomate, las patatas, la carne y el queso, y cubre con la salsa.'], { basicos: 'mostaza, pepinillos, pimentón' }),
  N('V', 'El plato viral más buscado en Google en 2025, según AOL', 'v-hot-honey', 'Bol de ternera con miel picante, boniato y cottage', 'CN', 'F D', 35, 'picada:130:p boniato:250:c cottage:100 aguacate:75 miel:10', [
    'Corta {boniato} en dados y ásalo a 210 °C con sal y pimentón. [[25]]',
    'Dora {picada} con sal, ajo en polvo y comino. [[7]]',
    'Mezcla {miel} con una pizca de guindilla.',
    'Monta el bol con el boniato, la carne, {cottage} y el aguacate, y termina con la miel picante.'], { basicos: 'pimentón, comino, ajo en polvo, guindilla' }),
  N('V', 'Pasta turca, viral en 2025', 'v-pasta-turca', 'Pasta turca con ternera y yogur', 'CN', 'R D', 20, 'pasta:75:c picada:120:p yogur:125 cherry:120 cebolla:50 ajo:4 mantequilla:7', [
    'Cuece {pasta}. [[10]]',
    'Dora {picada} con la cebolla picada, pimentón, comino y sal. [[8]]',
    'Mezcla {yogur} con el ajo rallado y una pizca de sal.',
    'Derrite la mantequilla con una cucharadita de pimentón. [[1]]',
    'Sirve la pasta con el yogur, la carne, los cherrys en mitades y la mantequilla por encima.'], { basicos: 'pimentón, comino' }),
  N('V', 'Ensalada densa de alubias de Violet Witchel, TikTok', 'v-dense-bean', 'Ensalada densa de alubias, garbanzos y pollo', 'CN', 'R', 20, 'alubia:130:c garbanzo:80 pollo:110:p pimrojo:100 pepino:120 tomateseco:20 feta:25 limon:30 aove:8', [
    'Dora {pollo} en dados con orégano y sal. [[7]]',
    'Enjuaga {alubia} y {garbanzo}.',
    'Pica pequeños el pimiento, el pepino y {tomateseco}.',
    'Mezcla todo con el queso, el limón, el aceite y orégano. Gana si reposa un rato en la nevera.'], { basicos: 'orégano', tag: 'legumbre' }),
  N('V', 'Ensalada de pepino de Logan Moffitt, TikTok', 'v-pepino-salmon', 'Ensalada de pepino con salmón ahumado y arroz', 'CN', 'R', 20, 'pepino:250 ahumado:90:p arroz:70:c untar:30 soja:10 aguacate:75', [
    'Cuece {arroz} y enfríalo. [[16]]',
    'Corta el pepino muy fino y mézclalo en un bote con {soja}, un chorrito de vinagre y sésamo. Cierra y agita.',
    'Añade {ahumado} en tiras, el queso en trocitos y el aguacate.',
    'Sirve sobre el arroz.'], { basicos: 'vinagre, sésamo' }),
  N('V', 'Ensalada de arroz crujiente, viral en redes', 'v-arroz-crujiente', 'Ensalada de arroz crujiente con pollo', 'CN', 'D', 40, 'arroz:75:c pollo:140:p pepino:150 zanahoria:80 repollo:80 soja:15 cacahuete:15 limon:30 aove:8', [
    'Cuece {arroz} y sécalo bien. [[16]]',
    'Mézclalo con un poco de soja y la mitad del aceite, extiéndelo en una bandeja y hornéalo a 210 °C hasta que cruja. [[18]]',
    'Dora {pollo} en tiras. [[6]]',
    'Bate la crema de cacahuete con el resto de la soja, el limón y una cucharada de agua.',
    'Mezcla las verduras en tiras con el pollo y la salsa, y añade el arroz al final.']),
  N('V', 'Pasta al vodka popularizada por Gigi Hadid, en versión sin alcohol', 'v-pasta-gigi', 'Pasta rosa picante con gambas', 'CN', 'R D', 20, 'pasta:80:c gambas:150:p tomatetri:120 nata:45 parmesano:12 cebolla:50 ajo:5 aove:7', [
    'Cuece {pasta} y guarda medio vaso del agua. [[10]]',
    'Mientras, pocha la cebolla y el ajo con el aceite y una pizca de guindilla. [[5]]',
    'Añade {tomatetri} y deja que se concentre y oscurezca. [[6]]',
    'Echa {nata} y las gambas. [[3]]',
    'Mezcla con la pasta, el queso y un chorro del agua.'], { basicos: 'guindilla' }),
  N('V', 'Pan plano de cottage, viral en TikTok', 'v-cottage-wrap', 'Wrap de cottage y huevo con pavo', 'N', 'F', 45, 'cottage:200:p huevo:112 pavococido:50 aguacate:75 tomate:100 lechuga:50 pan:60:c', [
    'Tritura {cottage} con {huevo}, orégano y sal.',
    'Extiende la mezcla fina sobre papel de horno y hornéala a 180 °C hasta que esté dorada y firme. [[32]]',
    'Déjala templar y despega el papel. [[8]]',
    'Rellénala con el pavo, el aguacate, el tomate y la lechuga, enrolla y sirve con {pan}.'], { basicos: 'orégano' }),
  N('V', 'Huevos con cottage, viral en Reels', 'v-cottage-huevos', 'Revuelto cremoso con cottage y tostada', 'N', 'R F', 10, 'huevo:112:p cottage:120 pan:90:c cherry:150 espinaca:60 aove:6', [
    'Saltea los cherrys y las espinacas con la mitad del aceite. [[4]]',
    'Bate {huevo} con {cottage} y cuájalo a fuego suave sin dejar de remover. [[3]]',
    'Tuesta {pan} y sirve todo junto con pimienta.']),
  N('V', 'Bol de tacos con cottage, viral en redes', 'v-taco-bowl', 'Bol de taco con cottage y maíz', 'CN', 'F', 25, 'picada:120:p alubiaroja:130:c cottage:90 maiz:60 lechuga:100 tomate:100 cebolla:40 tortillas:40', [
    'Dora {picada} con la cebolla, comino, pimentón y sal. [[7]]',
    'Añade {alubiaroja} escurridas y caliéntalas. [[3]]',
    'Tuesta la tortilla en tiras hasta que cruja. [[4]]',
    'Monta el bol con la lechuga, el tomate, {maiz}, la carne con alubias, {cottage} y la tortilla.'], { basicos: 'comino, pimentón', tag: 'legumbre' }),
  N('V', 'Tortitas de calabacín y huevo, virales en TikTok en español', 'v-tortitas-calabacin', 'Tortitas de calabacín, huevo y queso', 'N', 'F', 25, 'calabacin:250 huevo:112:p fundir:30 avena:40:c yogur:80 aove:6', [
    'Ralla el calabacín, sálalo y escúrrelo bien con las manos. [[8]]',
    'Mézclalo con {huevo}, {avena}, el queso y pimienta.',
    'Haz tortitas en la sartén con el aceite, por los dos lados. [[8]]',
    'Sirve con el yogur mezclado con ajo en polvo y eneldo.'], { basicos: 'ajo en polvo, eneldo seco' }),
  N('V', 'Fajita de huevo, jamón y mozzarella, viral en TikTok en español', 'v-fajita-huevo', 'Tortilla plegada de huevo, pavo y mozzarella', 'N', 'R F', 10, 'huevo:112:p tortillas:80:c pavococido:50 mozzarella:40 tomate:160 aove:4', [
    'Bate {huevo} y viértelo en la sartén con el aceite.',
    'Antes de que cuaje pon {tortillas} encima y da la vuelta a todo junto. [[2]]',
    'Reparte el pavo y {mozzarella}, dobla y tuesta por los dos lados. [[3]]',
    'Acompaña con el tomate aliñado.']),
  N('V', 'Quesadilla de pollo y miel, viral en redes', 'v-quesadilla-bbq', 'Quesadilla de pollo, miel y pimentón ahumado', 'CN', 'R D', 20, 'pollo:130:p tortillas:80:c fundir:35 pimrojo:100 cebolla:50 miel:8 tomatetri:40 lechuga:80 aove:4', [
    'Saltea el pimiento y la cebolla en tiras con el aceite. [[6]]',
    'Añade {pollo} en dados pequeños y dóralo. [[5]]',
    'Mezcla {tomatetri}, {miel}, pimentón ahumado y un chorrito de vinagre. Échalo y deja que se pegue al pollo. [[3]]',
    'Rellena {tortillas} con el pollo y el queso, dobla y tuesta. [[4]]',
    'Sirve con la ensalada.'], { basicos: 'pimentón ahumado, vinagre' }),
  N('V', 'Sartén cremosa de pollo y brócoli, viral en redes', 'v-pollo-brocoli', 'Pollo cremoso con brócoli en una sartén', 'CN', 'F', 25, 'pollo:160:p brocoli:220 arroz:70:c untar:35 leche:80 ajo:6 parmesano:12 aove:6', [
    'Cuece {arroz}. [[16]]',
    'Mientras, cuece {brocoli} al vapor. [[4]]',
    'Dora {pollo} en dados con el aceite y añade el ajo. [[7]]',
    'Echa {leche} y el queso de untar, y remueve hasta que quede cremoso. [[3]]',
    'Junta el brócoli, ralla el queso por encima y sirve con el arroz.']),
  N('V', 'Sopa de lasaña, viral en TikTok', 'v-sopa-lasana', 'Sopa de lasaña', 'CN', 'F D', 35, 'picada:110:p lasana:65:c tomatetri:200 caldo:350 cebolla:70 zanahoria:60 ajo:5 requeson:50 aove:4', [
    'Pocha la cebolla, la zanahoria y el ajo picados con el aceite. [[8]]',
    'Dora {picada} con orégano y sal. [[5]]',
    'Añade {tomatetri} y {caldo}, y deja que hierva. [[8]]',
    'Rompe {lasana} en trozos, échala y remueve a menudo hasta que esté tierna. [[10]]',
    'Sirve con {requeson} por encima.'], { basicos: 'orégano' }),
  N('V', '«Egg roll in a bowl», muy popular en redes', 'v-eggroll-bowl', 'Bol de cerdo y repollo salteado', 'CN', 'R', 20, 'cerdo:150:p repollo:220 zanahoria:80 arroz:70:c soja:18 ajo:6 huevo:56 aove:7', [
    'Cuece {arroz}. [[16]]',
    'Mientras, corta {cerdo} en tiras muy finas y dóralo a fuego fuerte con el aceite. [[4]]',
    'Añade el ajo, jengibre molido, el repollo y la zanahoria en tiras. Que sigan crujientes. [[5]]',
    'Haz un hueco, cuaja {huevo} y mezcla.',
    'Termina con {soja} y sirve con el arroz.'], { basicos: 'jengibre molido' }),
  N('V', 'Repollo estofado con carne, viral en redes', 'v-repollo-carne', 'Repollo guisado con carne y tomate', 'CN', 'F', 40, 'picada:130:p repollo:280 arroz:55:c tomatetri:150 cebolla:70 ajo:5 caldo:250 aove:4', [
    'Dora {picada} con la cebolla, el ajo y el aceite. [[8]]',
    'Añade pimentón, {tomatetri} y {caldo}.',
    'Echa el repollo en trozos y cuece tapado. [[12]]',
    'Incorpora {arroz} y cuece hasta que esté tierno. Añade agua si se seca. [[17]]'], { basicos: 'pimentón' }),
  N('V', 'Aguacates rellenos, virales en TikTok en España en 2026', 'v-aguacate-mango', 'Aguacates rellenos de gambas y mango', 'N', 'R D', 12, 'gambas:170:p mango:120 aguacate:150 cebolla:25 limon:40 pan:70:c yogur:30', [
    'Saltea o cuece {gambas} y enfríalas. [[3]]',
    'Mézclalas con {mango} en dados, la cebolla muy picada, el limón y el yogur.',
    'Parte el aguacate, rellénalo y sirve con {pan} tostado.']),
  N('V', 'Garbanzos crujientes, muy populares en redes', 'v-garbanzos-cesar', 'Ensalada César con garbanzos crujientes', 'CN', 'F', 35, 'garbanzo:160:c pollo:120:p lechuga:150 parmesano:20 yogur:60 limon:20 ajo:2 aove:8', [
    'Seca {garbanzo}, mézclalos con la mitad del aceite y pimentón, y hornéalos a 210 °C hasta que crujan. [[28]]',
    'Dora {pollo} en filetes. [[7]]',
    'Bate el yogur con el limón, el ajo rallado, mostaza y la mitad del queso.',
    'Mezcla la lechuga con la salsa y añade el pollo, los garbanzos y el resto del queso.'], { basicos: 'pimentón, mostaza', tag: 'legumbre' }),
  N('V', 'Fideos con crema de cacahuete, muy populares en redes', 'v-noodles-cacahuete', 'Noodles con salsa de cacahuete y pollo', 'CN', 'R', 15, 'noodles:70:c pollo:140:p cacahuete:25 soja:15 pepino:120 zanahoria:70 limon:20 ajo:3 aove:3', [
    'Remoja {noodles} en agua hirviendo y escúrrelos. [[4]]',
    'Dora {pollo} en tiras con el aceite. [[6]]',
    'Bate {cacahuete} con {soja}, el limón, el ajo rallado y dos cucharadas de agua caliente.',
    'Mezcla todo con el pepino y la zanahoria en tiras.']),
  N('V', 'Bocadillo picado, viral en TikTok', 'v-chopped', 'Bocadillo picado de atún y huevo', 'N', 'R', 12, 'pan:100:c atun:80:p huevo:56 lechuga:60 tomate:80 cebolla:20 aceituna:15 yogur:40 aove:3', [
    'Cuece {huevo}. [[10]]',
    'Pon en la tabla {atun}, el huevo, la lechuga, el tomate, la cebolla y las aceitunas, y pícalo todo junto.',
    'Mézclalo con el yogur, el aceite y mostaza.',
    'Rellena {pan}.'], { basicos: 'mostaza' }),
  N('V', 'Gnocchi al horno en una bandeja, muy popular en redes', 'v-gnocchi-bandeja', 'Gnocchi crujientes al horno con pollo y cherrys', 'CN', 'F', 35, 'gnocchi:190:c contramuslo:150:p cherry:180 pimrojo:120 cebolla:60 mozzarella:35 aove:8', [
    'Calienta el horno a 210 °C.',
    'Mezcla {gnocchi} sin cocer con {contramuslo} en trozos, las verduras, el aceite, orégano y sal.',
    'Hornea hasta que todo esté dorado, removiendo a la mitad. [[25]]',
    'Reparte el queso y vuelve al horno hasta que se funda. [[3]]'], { basicos: 'orégano' }),
  N('V', 'Boniato relleno, muy popular en redes', 'v-boniato-relleno', 'Boniato relleno de atún y maíz', 'N', 'F', 15, 'boniato:300:c atun:100:p maiz:50 yogur:60 cebolla:20 fundir:20 limon:15', [
    'Pincha {boniato} y hazlo entero en el microondas hasta que esté tierno. [[9]]',
    'Mezcla {atun}, {maiz}, el yogur, la cebolla picada y el limón.',
    'Abre el boniato, rellénalo, cubre con el queso y gratina. [[4]]']),
  N('V', 'Salmón en dados con miel y ajo, muy popular en redes', 'v-salmon-miel', 'Dados de salmón con miel y soja', 'CN', 'R D', 20, 'salmon:140:p arroz:70:c miel:8 soja:15 ajo:4 brocoli:200 limon:15', [
    'Cuece {arroz}. [[16]]',
    'Mientras, corta {salmon} en dados y mézclalo con {miel}, {soja}, el ajo rallado y pimentón.',
    'Hazlo en la freidora de aire a 200 °C o en una sartén. [[7]]',
    'Cuece {brocoli} al vapor y sirve todo con limón. [[5]]'], { basicos: 'pimentón' }),
  N('V', 'Calamares en freidora de aire, virales en TikTok en español', 'v-calamares-aire', 'Calamares al estilo andaluz en freidora de aire', 'CN', 'F D', 25, 'calamar:200:p panrallado:35 patata:220:c lechuga:80 tomate:100 limon:40 aove:12', [
    'Haz {patata} en gajos con la mitad del aceite en la freidora de aire a 200 °C. [[18]]',
    'Seca muy bien {calamar}, sálalo y pásalo por {panrallado} con un poco de harina.',
    'Úntalo con el resto del aceite y hazlo a 200 °C, dando la vuelta a la mitad. [[9]]',
    'Sirve con la ensalada y limón.'], { basicos: 'harina' }),
  N('V', 'Bol de carne picada con arroz de coliflor, viral en TikTok en español', 'v-arroz-coliflor', 'Arroz de coliflor con carne especiada y alubias', 'N', 'R', 20, 'picada:120:p coliflor:300 alubia:120:c cebolla:60 pimverde:80 ajo:5 aguacate:75 aove:3', [
    'Pica la coliflor hasta que parezca arroz.',
    'Dora {picada} con la cebolla, el pimiento, el ajo, comino y pimentón. [[8]]',
    'Añade {alubia} y calienta. [[2]]',
    'Saltea la coliflor aparte con el aceite y sal. [[5]]',
    'Sirve la carne sobre la coliflor con el aguacate.'], { basicos: 'comino, pimentón', tag: 'legumbre' }),

  // ——— Cocineros
  N('K', 'Marmitako, como el que cocina Karlos Arguiñano', 'k-marmitako', 'Marmitako de bonito', 'CN', 'E D', 45, 'atunfresco:170:p patata:300:c pimverde:80 cebolla:80 tomatetri:60 ajo:5 caldo:350 aove:10', [
    'Pocha la cebolla, el pimiento y el ajo picados con el aceite. [[12]]',
    'Rompe {patata} en trozos con el cuchillo para que suelte almidón, y rehógala con pimentón y {tomatetri}. [[4]]',
    'Cubre con {caldo} y cuece a fuego suave. [[22]]',
    'Apaga el fuego, mete {atunfresco} en dados y tapa. Se hace con el calor. [[5]]'], { basicos: 'pimentón' }),
  N('K', 'Merluza al vapor con salsa de yogur de Karlos Arguiñano', 'k-merluza-yogur', 'Merluza al vapor con salsa de yogur', 'CN', 'R F', 25, 'merluza:200:p patata:260:c yogur:100 judia:150 limon:15 aove:10', [
    'Cuece {patata} en trozos y añade {judia} a la mitad. [[18]]',
    'Haz {merluza} al vapor, tapada. [[5]]',
    'Mezcla el yogur con el limón, eneldo, sal y la mitad del aceite.',
    'Sirve el pescado con la verdura, la salsa y el resto del aceite.'], { basicos: 'eneldo seco' }),
  N('K', 'Merluza con patatas y crujiente de pistacho de Karlos Arguiñano', 'k-merluza-pistacho', 'Merluza al horno con pistacho', 'CN', 'E D', 45, 'merluza:190:p patata:270:c pistacho:18 panrallado:10 cebolla:70 calabacin:150 aove:9', [
    'Calienta el horno a 200 °C. Hornea {patata}, la cebolla y el calabacín en rodajas finas con la mitad del aceite. [[25]]',
    'Pica {pistacho} y mézclalo con {panrallado} y el resto del aceite.',
    'Pon {merluza} sobre la verdura, cubre con el pistacho y hornea. [[10]]']),
  N('K', 'Garbanzos con bacalao de Karlos Arguiñano', 'k-garbanzos-bacalao', 'Garbanzos con bacalao y espinacas', 'CN', 'F', 30, 'garbanzo:200:c bacalao:140:p espinaca:150 cebolla:80 tomatetri:80 ajo:6 caldo:200 aove:10', [
    'Pocha la cebolla y el ajo con el aceite. [[8]]',
    'Añade pimentón, {tomatetri}, {garbanzo} y {caldo}, y cuece. [[10]]',
    'Echa las espinacas y {bacalao} en trozos, tapa y deja que se haga. [[6]]'], { basicos: 'pimentón', tag: 'legumbre' }),
  N('K', 'Patatas con bacalao de Karlos Arguiñano', 'k-patatas-bacalao', 'Patatas guisadas con bacalao', 'CN', 'F', 40, 'bacalao:190:p patata:320:c cebolla:80 pimrojo:80 ajo:6 caldo:350 guisante:50 aove:11', [
    'Pocha la cebolla, el pimiento y el ajo con el aceite. [[10]]',
    'Añade {patata} rota en trozos y pimentón, cubre con {caldo} y cuece. [[22]]',
    'Incorpora {bacalao} en trozos y los guisantes, y mueve la cazuela para que ligue. [[6]]'], { basicos: 'pimentón' }),
  N('K', 'Crema de lentejas de Karlos Arguiñano, viral en prensa', 'k-crema-lentejas', 'Crema de lentejas con huevo', 'CN', 'F', 30, 'lenteja:240:c zanahoria:80 puerro:80 huevo:112:p caldo:250 jamon:15 aove:9', [
    'Pocha el puerro y la zanahoria con el aceite. [[10]]',
    'Añade {lenteja} y {caldo}, cuece y tritura hasta que quede fina. [[8]]',
    'Escalfa o cuece {huevo}. [[6]]',
    'Tuesta el jamón en la sartén hasta que cruja y sirve todo sobre la crema. [[2]]'], { tag: 'legumbre' }),
  N('K', 'Huevos a la flamenca exprés de Dani García', 'k-flamenca', 'Huevos a la flamenca', 'CN', 'R F', 20, 'huevo:112:p tomatetri:180 jamon:20 chorizo:12 guisante:80 patata:200:c cebolla:60 aove:6', [
    'Haz {patata} en dados al microondas, tapada. [[7]]',
    'Mientras, pocha la cebolla con el aceite, añade {chorizo} y el jamón en trozos. [[6]]',
    'Echa {tomatetri} y pimentón, y cuece. [[6]]',
    'Incorpora las patatas y los guisantes, haz dos huecos y casca {huevo}. Tapa hasta que cuajen las claras. [[4]]'], { basicos: 'pimentón' }),
  N('K', 'Alubias de bote con berberechos de Dani García', 'k-alubias-berberechos', 'Alubias con berberechos', 'CN', 'R', 20, 'alubia:260:c berberecho:110:p puerro:80 ajo:6 mantequilla:8 pan:40 aove:6', [
    'Pocha el puerro y el ajo muy picados con el aceite. [[8]]',
    'Añade {alubia} escurridas y el líquido de los berberechos. Cuece suave. [[6]]',
    'Fuera del fuego, liga con la mantequilla moviendo la cazuela.',
    'Echa {berberecho} y sirve con {pan} tostado.'], { tag: 'legumbre' }),
  N('K', 'Pasta con pesto de albahaca y brócoli de Dani García', 'k-pasta-brocoli', 'Pasta con pesto y brócoli', 'CN', 'R', 15, 'pasta:75:c brocoli:200 pesto:20 pollo:130:p parmesano:10', [
    'Cuece {pasta} y añade {brocoli} en ramilletes pequeños cinco minutos antes del final. [[10]]',
    'Mientras, dora {pollo} en tiras. [[6]]',
    'Escurre, guarda un poco de agua y mezcla todo con {pesto}.',
    'Aplasta parte del brócoli para que forme salsa y ralla el queso.']),
  N('K', 'La tortilla con patatas de bolsa que popularizó Ferran Adrià', 'k-tortilla-chips', 'Tortilla de patatas fritas de bolsa', 'N', 'R D', 12, 'huevo:168:p chips:45:c piquillo:60 jamon:15 lechuga:80 tomate:120 aove:4', [
    'Bate {huevo}, añade {chips} rotas y deja que se ablanden. [[5]]',
    'Mezcla {piquillo} en tiras y el jamón picado.',
    'Cuaja la tortilla en la sartén con el aceite por los dos lados. [[5]]',
    'Sirve con la ensalada.']),
  N('K', 'Sopa de ajo, con guiño a la de Martín Berasategui', 'k-sopa-ajo', 'Sopa de ajo con huevo y jamón', 'N', 'F', 25, 'pan:85:c ajo:15 jamon:25 huevo:112:p caldo:450 aove:10', [
    'Dora el ajo laminado con el aceite, sin que se queme. [[2]]',
    'Añade el jamón y {pan} en láminas, y rehoga con una cucharadita de pimentón. [[2]]',
    'Cubre con {caldo} y cuece. [[12]]',
    'Casca {huevo} dentro y deja que cuajen. [[3]]'], { basicos: 'pimentón' }),
  N('K', 'Arroz con calamares en su tinta, un plato de Jordi Cruz en versión sencilla', 'k-arroz-calamar', 'Arroz con calamares', 'CN', 'E D', 45, 'arroz:80:c calamar:200:p cebolla:80 pimverde:70 tomatetri:80 ajo:5 caldo:350 aove:10', [
    'Saltea {calamar} con el aceite a fuego fuerte y resérvalo. [[3]]',
    'Pocha la cebolla, el pimiento y el ajo muy picados. [[12]]',
    'Añade {tomatetri} y deja que se concentre. Si tienes un sobre de tinta, échalo aquí. [[5]]',
    'Incorpora {arroz}, el calamar y {caldo} caliente. Cuece sin remover. [[17]]',
    'Reposa tapado. [[4]]']),
  N('K', 'Salsa de tomate con mantequilla y cebolla de Marcella Hazan', 'k-hazan', 'Espaguetis con la salsa de Marcella Hazan y albóndigas', 'CN', 'D', 50, 'espagueti:75:c tomatetri:220 mantequilla:12 cebolla:80 picada:120:p parmesano:10 panrallado:8', [
    'Pon a cocer suave {tomatetri} con la mantequilla, la cebolla partida en dos y sal. [[35]]',
    'Mezcla {picada} con {panrallado}, sal y pimienta. Haz bolitas y dóralas. [[8]]',
    'Mientras, cuece {espagueti}. [[9]]',
    'Retira la cebolla, mete las albóndigas en la salsa y mezcla con la pasta y el queso. [[3]]']),
  N('K', 'Shakshuka, muy asociada a Yotam Ottolenghi', 'k-shakshuka', 'Shakshuka con feta', 'CN', 'F D', 30, 'huevo:112:p tomatetri:250 pimrojo:150 cebolla:80 ajo:6 feta:30 pan:85:c aove:9', [
    'Pocha la cebolla y el pimiento en tiras con el aceite. [[10]]',
    'Añade el ajo, comino y pimentón, y después {tomatetri}. Cuece hasta que espese. [[10]]',
    'Haz dos huecos, casca {huevo} y tapa. [[5]]',
    'Desmiga el queso por encima y sirve con {pan}.'], { basicos: 'comino, pimentón' }),
  N('K', 'Mejadra, del libro «Jerusalén» de Ottolenghi y Tamimi', 'k-mejadra', 'Arroz con lentejas y cebolla crujiente', 'CN', 'F', 35, 'arroz:55:c lenteja:170 cebolla:150 huevo:112:p yogur:80 pepino:80 aove:12', [
    'Corta la cebolla en aros finos y fríela en la sartén con el aceite hasta que esté muy dorada. [[12]]',
    'Cuece {arroz} con comino, canela y sal. Añade {lenteja} al final. [[16]]',
    'Haz {huevo} a la plancha o cocido. [[4]]',
    'Mezcla el arroz con la mitad de la cebolla y sirve con el resto, el huevo y el yogur con pepino.'], { basicos: 'comino, canela', tag: 'legumbre' }),
  N('K', 'Huevos turcos, un desayuno que popularizó Nigella Lawson', 'k-huevos-turcos', 'Huevos turcos con yogur y pan', 'N', 'R D', 15, 'huevo:112:p griego:150 pan:85:c ajo:3 mantequilla:8 pepino:120', [
    'Mezcla {griego} con el ajo rallado y sal, y templa el bol sobre agua caliente.',
    'Escalfa {huevo}. [[3]]',
    'Derrite la mantequilla con pimentón y una pizca de guindilla. [[1]]',
    'Pon el yogur en el plato, los huevos encima y la mantequilla. Sirve con {pan} y el pepino.'], { basicos: 'pimentón, guindilla' }),
  N('K', 'Huevos revueltos al estilo de Gordon Ramsay', 'k-ramsay', 'Revuelto cremoso con champiñones y tostada', 'N', 'R', 12, 'huevo:168:p mantequilla:8 yogur:20 pan:95:c champinon:150 cherry:120', [
    'Dora los champiñones y los cherrys con sal. [[6]]',
    'Pon {huevo} y la mantequilla en un cazo frío. Lleva al fuego y remueve sin parar, sacándolo y metiéndolo del calor. [[4]]',
    'Para la cocción con el yogur y salpimienta al final.',
    'Sirve sobre {pan} tostado.']),
  N('K', 'Pollo en suero de leche de Samin Nosrat, el número 1 de NYT Cooking', 'k-nosrat', 'Pollo asado marinado en kéfir', 'CN', 'F D', 50, 'contramuslo:190:p kefir:120 patata:280:c zanahoria:120 limon:20 aove:8', [
    'Mezcla {contramuslo} con {kefir} y sal. Déjalo en la nevera desde la noche anterior si puedes.',
    'Calienta el horno a 210 °C y hornea {patata} y la zanahoria en trozos con el aceite. [[15]]',
    'Escurre el pollo, ponlo sobre la verdura y hornea hasta que esté bien dorado. [[28]]',
    'Termina con limón.']),
  N('K', 'Guiso de garbanzos, coco y cúrcuma de Alison Roman', 'k-roman', 'Garbanzos guisados con coco y cúrcuma', 'CN', 'F D', 35, 'garbanzo:220:c coco:90 caldo:200 espinaca:120 cebolla:80 ajo:6 yogur:60 huevo:112:p aove:4', [
    'Pocha la cebolla y el ajo con el aceite, jengibre molido y cúrcuma. [[8]]',
    'Añade {garbanzo} y dóralos. Aparta unos pocos para decorar. [[6]]',
    'Echa {coco} y {caldo}, aplasta parte de los garbanzos y cuece. [[14]]',
    'Incorpora las espinacas, y sirve con {huevo} cocidos, el yogur y los garbanzos dorados.'], { basicos: 'cúrcuma, jengibre molido', tag: 'legumbre' }),
  N('K', 'Pollo con miel y ajo de Nagi Maehashi (RecipeTin Eats)', 'k-nagi', 'Pollo con miel y ajo', 'CN', 'R', 20, 'pollo:170:p arroz:72:c miel:12 soja:12 ajo:8 judia:180 mantequilla:7', [
    'Cuece {arroz}. [[16]]',
    'Mientras, cuece {judia}. [[8]]',
    'A la vez, pasa {pollo} en filetes por un poco de harina y dóralo con la mantequilla. [[7]]',
    'Añade el ajo, {miel}, {soja} y un chorrito de vinagre, y deja que se glasee. [[2]]'], { basicos: 'harina, vinagre' }),
  N('K', 'Pollo teriyaki, de los más populares de RecipeTin Eats', 'k-teriyaki', 'Contramuslo teriyaki con brócoli', 'CN', 'R', 25, 'contramuslo:170:p arroz:72:c soja:20 miel:10 ajo:4 brocoli:200 aove:3', [
    'Cuece {arroz}. [[16]]',
    'Mientras, dora {contramuslo} con el aceite por los dos lados. [[10]]',
    'Mezcla {soja}, {miel}, el ajo rallado y jengibre molido. Échalo y reduce hasta que brille. [[3]]',
    'Cuece {brocoli} al vapor y sirve todo con sésamo. [[5]]'], { basicos: 'jengibre molido, sésamo' }),
  N('K', 'El bol de salmón glaseado de NYT Cooking, aquí sin miso', 'k-salmon-glaseado', 'Bol de salmón glaseado con pepino', 'CN', 'F D', 30, 'salmon:140:p arroz:72:c soja:14 miel:8 pepino:150 zanahoria:70 ajo:3', [
    'Cuece {arroz}. [[16]]',
    'Mezcla {soja}, {miel}, el ajo y jengibre molido, y unta {salmon}.',
    'Hornéalo a 210 °C hasta que se dore por encima. [[10]]',
    'Aliña el pepino y la zanahoria con vinagre, y sirve sobre el arroz.'], { basicos: 'jengibre molido, vinagre' }),
  N('K', 'Pollo en bandeja con patatas y yogur de ajo de Melissa Clark (NYT Cooking)', 'k-clark', 'Bandeja de pollo, patatas y yogur de ajo', 'CN', 'F', 45, 'contramuslo:180:p patata:290:c puerro:100 yogur:80 ajo:4 lechuga:60 limon:15 aove:9', [
    'Mezcla {contramuslo} y {patata} en trozos con comino, pimentón picante, sal y el aceite.',
    'Hornea a 220 °C. [[20]]',
    'Añade el puerro en rodajas y sigue hasta que todo esté dorado. [[18]]',
    'Mezcla el yogur con el ajo rallado y repártelo. Termina con las hojas verdes y el limón.'], { basicos: 'comino, pimentón picante' }),

  // ——— Tradicionales
  N('T', 'La Mancha', 't-pisto', 'Pisto manchego con huevo', 'CN', 'F', 40, 'calabacin:180 pimrojo:100 pimverde:80 cebolla:100 tomatetri:180 huevo:112:p pan:85:c aove:12', [
    'Pocha la cebolla y los pimientos en dados con el aceite. [[12]]',
    'Añade el calabacín en dados y sofríe. [[8]]',
    'Echa {tomatetri} y cuece hasta que se evapore el agua. [[14]]',
    'Haz {huevo} a la plancha y sirve con {pan}. [[3]]']),
  N('T', 'La Rioja', 't-patatas-riojana', 'Patatas a la riojana', 'CN', 'F D', 45, 'patata:320:c chorizo:35 cerdo:100:p cebolla:80 pimverde:80 ajo:6 caldo:350 aove:3', [
    'Pocha la cebolla, el pimiento y el ajo con el aceite. [[10]]',
    'Añade {cerdo} en dados y {chorizo} en rodajas, y dora. [[4]]',
    'Rompe {patata} en trozos, rehógala con pimentón y cubre con {caldo}. [[25]]',
    'Deja reposar para que espese. [[5]]'], { basicos: 'pimentón' }),
  N('T', 'Asturias, en versión ligera', 't-fabada', 'Fabada ligera', 'CN', 'F D', 35, 'alubia:270:c chorizo:25 cerdo:110:p cebolla:60 ajo:5 caldo:250 repollo:100 aove:3', [
    'Cuece {cerdo} en dados con {chorizo}, la cebolla entera, el ajo y {caldo}. [[15]]',
    'Añade {alubia} y pimentón, y deja a fuego muy suave, moviendo la cazuela sin remover. [[12]]',
    'Saltea el repollo con el aceite y sirve al lado. [[6]]'], { basicos: 'pimentón', tag: 'legumbre' }),
  N('T', 'Madrid, en versión rápida', 't-cocido', 'Cocido rápido con pollo y verduras', 'CN', 'F D', 40, 'garbanzo:190:c contramuslo:130:p patata:120 zanahoria:80 repollo:120 chorizo:12 caldo:500 aove:5', [
    'Pon {caldo} a hervir con {contramuslo}, {chorizo}, {patata} y la zanahoria. [[20]]',
    'Añade {garbanzo} y cuece. [[8]]',
    'Cuece el repollo aparte y saltéalo con el aceite. [[8]]',
    'Sirve primero el caldo y luego el resto.'], { tag: 'legumbre' }),
  N('T', 'Andalucía', 't-potaje', 'Potaje de vigilia', 'CN', 'F', 30, 'garbanzo:200:c bacalao:120:p espinaca:150 huevo:56 cebolla:70 ajo:6 pan:20 caldo:250 aove:9', [
    'Dora el ajo y {pan}, y májalos con comino y un poco de caldo. [[3]]',
    'Pocha la cebolla con el aceite. Añade pimentón, {garbanzo}, {caldo} y el majado. [[12]]',
    'Echa las espinacas y {bacalao} en trozos. [[6]]',
    'Sirve con {huevo} cocido y picado. [[10]]'], { basicos: 'comino, pimentón', tag: 'legumbre' }),
  N('T', 'Navarra y La Rioja', 't-menestra', 'Menestra de verduras con jamón y huevo', 'CN', 'F', 30, 'alcachofa:120 judia:120 guisante:80 zanahoria:80 patata:200:c jamon:35:p huevo:56 cebolla:50 ajo:4 aove:11', [
    'Cuece {patata}, la zanahoria y {judia}. Añade los guisantes al final. [[14]]',
    'Dora el ajo, la cebolla, {alcachofa} y {jamon} con el aceite. [[6]]',
    'Junta todo con un poco del agua de cocción y una cucharadita de harina. [[4]]',
    'Sirve con {huevo} cocido.'], { basicos: 'harina' }),
  N('T', 'Navarra', 't-ajoarriero', 'Bacalao al ajoarriero', 'CN', 'F D', 35, 'bacalao:200:p pimrojo:100 pimverde:60 cebolla:80 tomatetri:120 patata:220:c ajo:8 aove:13', [
    'Pocha la cebolla, los pimientos y el ajo con el aceite. [[14]]',
    'Añade {tomatetri} y pimentón. [[6]]',
    'Haz {patata} en dados al microondas y añádela. [[8]]',
    'Desmiga {bacalao}, incorpóralo y deja que se haga. [[6]]'], { basicos: 'pimentón' }),
  N('T', 'La Rioja', 't-bacalao-riojana', 'Bacalao a la riojana', 'CN', 'F', 35, 'bacalao:200:p piquillo:120 tomatetri:150 cebolla:90 ajo:6 pan:85:c aove:13', [
    'Pocha la cebolla y el ajo con el aceite. [[10]]',
    'Añade {tomatetri} y {piquillo} en tiras, y cuece. [[12]]',
    'Pon {bacalao} encima, tapa y deja que se haga en la salsa. [[7]]',
    'Sirve con {pan} para mojar.']),
  N('T', 'Toda España', 't-pollo-ajillo', 'Pollo al ajillo con patatas', 'CN', 'F D', 40, 'contramuslo:190:p patata:300:c ajo:18 aove:10 limon:15 lechuga:80', [
    'Dora {contramuslo} en trozos con el aceite. [[12]]',
    'Añade el ajo laminado y deja que tome color. [[2]]',
    'Riega con medio vaso de vino blanco, y reduce hasta que quede jugoso. [[10]]',
    'Haz {patata} en dados al horno o al microondas y mézclala con el pollo. [[10]]',
    'Sirve con las hojas verdes y limón.'], { basicos: 'vino blanco, laurel' }),
  N('T', 'Toda España', 't-pollo-pepitoria', 'Pollo en pepitoria', 'CN', 'E', 45, 'contramuslo:170:p arroz:65:c almendra:18 huevo:56 cebolla:100 ajo:6 caldo:250 aove:5', [
    'Dora {contramuslo} con el aceite y resérvalo. [[8]]',
    'Pocha la cebolla. Añade cúrcuma o azafrán y {caldo}. [[8]]',
    'Tritura {almendra} tostadas, el ajo dorado, la yema de {huevo} cocido y un poco de caldo. [[2]]',
    'Junta todo con el pollo y cuece hasta que espese. [[18]]',
    'Mientras, cuece {arroz}. Sirve el guiso con el arroz y la clara picada. [[16]]'], { basicos: 'cúrcuma o azafrán' }),
  N('T', 'Toda España', 't-pollo-chilindron', 'Pollo al chilindrón', 'CN', 'F', 45, 'contramuslo:180:p pimrojo:180 cebolla:100 tomatetri:150 jamon:15 ajo:6 patata:250:c aove:7', [
    'Dora {contramuslo} con el aceite y resérvalo. [[8]]',
    'Pocha la cebolla, el pimiento en tiras, el ajo y el jamón. [[12]]',
    'Añade {tomatetri} y el pollo, y guisa tapado. [[20]]',
    'Mientras, cuece {patata} y sirve todo junto. [[18]]']),
  N('T', 'Toda España', 't-conejo', 'Conejo al ajillo con patatas al horno', 'CN', 'F D', 50, 'conejo:200:p patata:300:c ajo:15 cebolla:70 aove:12 limon:15', [
    'Hornea {patata} y la cebolla en rodajas con la mitad del aceite a 200 °C. [[30]]',
    'Mientras, dora {conejo} con el resto del aceite y sal. [[15]]',
    'Añade el ajo picado, tomillo y medio vaso de vino blanco, y reduce. [[12]]',
    'Sirve con limón.'], { basicos: 'tomillo, vino blanco' }),
  N('T', 'Valencia', 't-arroz-horno', 'Arroz al horno con garbanzos', 'CN', 'E D', 50, 'arroz:65:c garbanzo:90 cerdo:120:p tomate:160 patata:80 ajo:10 caldo:300 chorizo:12 aove:7', [
    'Calienta el horno a 210 °C.',
    'Dora {cerdo} en dados, {chorizo}, la patata en rodajas y el ajo con el aceite en una cazuela apta para horno. [[8]]',
    'Rehoga {arroz} con pimentón, añade {garbanzo} y {caldo} hirviendo. [[3]]',
    'Pon el tomate en mitades encima y hornea sin remover. [[20]]',
    'Reposa. [[5]]'], { basicos: 'pimentón', tag: 'legumbre' }),
  N('T', 'Valencia', 't-paella', 'Arroz en paella con pollo y verduras', 'CN', 'E D', 50, 'arroz:80:c pollo:150:p judia:120 alcachofa:100 tomatetri:80 pimrojo:60 ajo:5 caldo:400 aove:11', [
    'Dora {pollo} en trozos con el aceite. [[8]]',
    'Sofríe el pimiento, {judia} y {alcachofa}. [[8]]',
    'Añade el ajo, pimentón y {tomatetri}. [[4]]',
    'Reparte {arroz}, echa {caldo} caliente con azafrán o cúrcuma y no lo muevas más. [[18]]',
    'Reposa tapado con un paño. [[5]]'], { basicos: 'pimentón, cúrcuma o azafrán' }),
  N('T', 'Gandía', 't-fideua', 'Fideuá de calamar y gambas', 'CN', 'E D', 35, 'fideos:80:c gambas:110:p calamar:110 tomatetri:80 ajo:6 cebolla:60 caldo:350 aove:12', [
    'Dora {fideos} con la mitad del aceite y resérvalos. [[3]]',
    'Saltea {calamar} y {gambas}, y resérvalos. [[3]]',
    'Pocha la cebolla y el ajo, y añade pimentón y {tomatetri}. [[8]]',
    'Echa los fideos y {caldo} caliente. A mitad de cocción reparte el marisco. [[12]]'], { basicos: 'pimentón' }),
  N('T', 'Galicia', 't-pulpo', 'Pulpo con patatas y pimentón', 'CN', 'R D', 25, 'pulpo:190:p patata:320:c aove:14 pimverde:80', [
    'Cuece {patata} en rodajas gruesas. [[18]]',
    'Templa {pulpo} en la misma agua y córtalo. [[2]]',
    'Mientras, haz el pimiento en tiras a la plancha. [[6]]',
    'Monta el pulpo sobre las patatas con el aceite, pimentón y sal gorda.'], { basicos: 'pimentón' }),
  N('T', 'Galicia', 't-caldo-gallego', 'Caldo gallego', 'CN', 'F', 40, 'alubia:180:c patata:160 repollo:180 cerdo:120:p chorizo:12 caldo:500 aove:6', [
    'Cuece {cerdo} en dados y {chorizo} en {caldo}. [[12]]',
    'Añade {patata} en trozos y el repollo picado. [[18]]',
    'Incorpora {alubia} y machaca unas pocas para espesar. [[6]]',
    'Termina con el aceite.'], { tag: 'legumbre' }),
  N('T', 'País Vasco y Cantabria', 't-bonito-tomate', 'Bonito con tomate y pimientos', 'CN', 'F', 30, 'atunfresco:180:p tomatetri:200 pimverde:100 cebolla:90 ajo:5 arroz:65:c aove:12', [
    'Pocha la cebolla, el pimiento y el ajo con el aceite. [[10]]',
    'Añade {tomatetri} y cuece hasta que espese. [[12]]',
    'Mientras, pon a cocer {arroz}. [[16]]',
    'Mete {atunfresco} en tacos en la salsa y apaga pronto para que quede jugoso. [[3]]']),
  N('T', 'Toda España', 't-merluza-romana', 'Merluza a la romana con pisto rápido', 'CN', 'D', 30, 'merluza:180:p huevo:56 calabacin:150 pimrojo:80 tomatetri:100 pan:75:c aove:13', [
    'Saltea el calabacín y el pimiento en dados con un tercio del aceite. Añade {tomatetri}. [[14]]',
    'Pasa {merluza} por harina y por {huevo} batido.',
    'Dórala en la sartén con el resto del aceite. [[6]]',
    'Escurre en papel y sirve con el pisto y {pan}.'], { basicos: 'harina' }),
  N('T', 'Navarra', 't-trucha', 'Trucha a la navarra', 'CN', 'R', 25, 'trucha:180:p jamon:25 patata:290:c lechuga:80 limon:20 aove:7', [
    'Cuece {patata}. [[18]]',
    'Mientras, tuesta el jamón en la sartén y resérvalo. [[2]]',
    'Haz {trucha} en esa misma sartén con el aceite. [[7]]',
    'Sirve la trucha con el jamón, las patatas, las hojas verdes y limón.']),
  N('T', 'Toda España', 't-calamares-tinta', 'Calamares encebollados', 'CN', 'F', 35, 'calamar:220:p cebolla:200 pimverde:60 ajo:6 arroz:70:c aove:13', [
    'Pocha la cebolla y el pimiento en tiras con el aceite, a fuego suave. [[18]]',
    'Mientras, cuece {arroz}. [[16]]',
    'Sube el fuego, añade el ajo y {calamar} seco. [[4]]',
    'Riega con un chorro de vino blanco y deja reducir. [[8]]',
    'Sirve con el arroz.'], { basicos: 'vino blanco, laurel' }),
  N('T', 'Toda España', 't-mejillones', 'Mejillones en salsa con patatas', 'CN', 'F D', 30, 'mejillon:170:p tomatetri:160 cebolla:80 ajo:6 patata:280:c aove:11', [
    'Haz {patata} en dados al horno a 220 °C con la mitad del aceite. [[25]]',
    'Mientras, pocha la cebolla y el ajo con el resto. [[8]]',
    'Añade {tomatetri}, un chorro de vino blanco y guindilla. [[8]]',
    'Incorpora {mejillon} y calienta sin que hierva mucho. [[4]]',
    'Sirve sobre las patatas.'], { basicos: 'vino blanco, guindilla' }),
  N('T', 'Toda España', 't-albondigas', 'Albóndigas en salsa con guisantes', 'CN', 'E D', 45, 'picada:140:p panrallado:12 huevo:56 guisante:90 zanahoria:80 cebolla:90 caldo:250 patata:220:c aove:5', [
    'Mezcla {picada} con {panrallado}, el huevo batido, ajo en polvo y sal. Haz bolas y dóralas. [[8]]',
    'Pocha la cebolla y la zanahoria con el aceite. [[10]]',
    'Añade una cucharadita de harina y {caldo}, y tritura si quieres. [[5]]',
    'Guisa las albóndigas y los guisantes en la salsa. [[15]]',
    'Mientras, asa o cuece {patata} en dados y sirve todo junto. [[18]]'], { basicos: 'ajo en polvo, harina' }),
  N('T', 'Toda España', 't-ensaladilla', 'Ensaladilla con atún y huevo', 'CN', 'F', 35, 'patata:260:c zanahoria:80 guisante:60 atun:80:p huevo:56 yogur:70 aceituna:15 piquillo:30 aove:11', [
    'Cuece {patata} y la zanahoria en dados, y {huevo}. [[14]]',
    'Añade los guisantes los últimos minutos y enfría todo. [[3]]',
    'Bate el yogur con el aceite, mostaza y limón o vinagre para hacer una mayonesa ligera.',
    'Mezcla con {atun}, el huevo y las aceitunas, y adorna con {piquillo}.'], { basicos: 'mostaza, vinagre' }),
  N('T', 'Canarias', 't-ropa-vieja', 'Ropa vieja de garbanzos', 'CN', 'F', 30, 'garbanzo:190:c prepPollo:110:p pimrojo:100 cebolla:80 patata:80 tomatetri:80 ajo:6 aove:6', [
    'Dora {patata} en dados pequeños con el aceite. [[10]]',
    'Añade la cebolla, el pimiento y el ajo en tiras. [[8]]',
    'Echa {garbanzo} y {prepPollo} deshilachado, y tuesta. [[5]]',
    'Termina con {tomatetri}, pimentón y comino. [[5]]'], { basicos: 'pimentón, comino', tag: 'legumbre' }),
  N('T', 'Cataluña', 't-empedrat', 'Empedrat de alubias y bacalao', 'CN', 'R', 20, 'alubia:240:c bacalao:120:p tomate:160 pimverde:60 cebolla:40 aceituna:20 huevo:56 aove:12', [
    'Cuece {bacalao} y desmígalo. [[6]]',
    'Cuece {huevo}. [[10]]',
    'Pica el tomate, el pimiento y la cebolla.',
    'Mezcla todo con {alubia}, las aceitunas, el aceite y vinagre.'], { basicos: 'vinagre', tag: 'legumbre' }),
  N('T', 'Cataluña', 't-escalivada', 'Escalivada con sardinas y pan', 'CN', 'F', 45, 'berenjena:180 pimrojo:150 cebolla:80 sardinas:150:p pan:85:c ajo:3 aove:8', [
    'Asa enteros la berenjena, el pimiento y la cebolla a 210 °C. [[35]]',
    'Pélalos y córtalos en tiras. Aliña con el aceite, ajo y sal.',
    'Haz {sardinas} a la plancha. [[4]]',
    'Tuesta {pan} y sírvelo todo encima.']),
  N('T', 'Extremadura y La Mancha', 't-migas', 'Migas ligeras con huevo y manzana', 'CN', 'D', 25, 'pan:95:c huevo:112:p chorizo:15 ajo:10 pimverde:80 manzana:90 aove:8', [
    'Humedece {pan} desmigado con un poco de agua y sal.',
    'Dora el ajo, el pimiento y {chorizo} con el aceite. [[6]]',
    'Añade el pan y pimentón, y remueve hasta que esté suelto y tostado. [[10]]',
    'Sirve con {huevo} a la plancha y la manzana en gajos. [[3]]'], { basicos: 'pimentón' }),
  N('T', 'Murcia', 't-zarangollo', 'Zarangollo con tostada', 'N', 'F', 30, 'calabacin:300 cebolla:120 huevo:112:p pan:85:c aove:11', [
    'Pocha la cebolla y el calabacín en rodajas finas con el aceite. [[18]]',
    'Añade {huevo} batido y remueve hasta que cuaje. [[2]]',
    'Sirve con {pan} tostado y orégano.'], { basicos: 'orégano' }),
  N('T', 'Córdoba', 't-salmorejo', 'Salmorejo con huevo y jamón', 'N', 'R', 15, 'tomate:400 pan:85:c huevo:112:p jamon:30 ajo:2 aove:14', [
    'Tritura el tomate con {pan}, el ajo, sal y un chorrito de vinagre.',
    'Añade el aceite poco a poco hasta que quede fino y enfría.',
    'Cuece {huevo}. [[10]]',
    'Sirve con el huevo picado y {jamon}.'], { basicos: 'vinagre' }),
  N('T', 'Toda España', 't-lentejas-verdura', 'Lentejas con verduras y arroz', 'CN', 'F', 35, 'lenteja:220 arroz:35:c zanahoria:80 pimverde:60 cebolla:70 tomatetri:60 pavo:100:p ajo:5 caldo:300 aove:10', [
    'Pocha la cebolla, la zanahoria, el pimiento y el ajo con el aceite. [[10]]',
    'Añade {pavo} en dados, pimentón y {tomatetri}. [[4]]',
    'Echa {caldo} y {arroz}, y cuece. [[14]]',
    'Incorpora {lenteja} y deja que tome sabor. [[5]]'], { basicos: 'pimentón, laurel', tag: 'legumbre' }),
  N('T', 'Toda España', 't-piquillos', 'Piquillos rellenos de bacalao', 'CN', 'E', 40, 'piquillo:160 bacalao:180:p leche:120 cebolla:80 tomatetri:80 ajo:4 arroz:65:c aove:11', [
    'Pocha la cebolla y el ajo con el aceite. Reserva la mitad. [[8]]',
    'A la otra mitad añade una cucharada de harina, {leche} y {bacalao} desmigado, y remueve hasta que espese. [[8]]',
    'Rellena {piquillo}, guardando dos para la salsa.',
    'Tritura la cebolla reservada con esos dos y {tomatetri}. Calienta los piquillos en la salsa. [[8]]',
    'Sirve con {arroz}. [[16]]'], { basicos: 'harina' }),
  N('T', 'Castilla', 't-cordero', 'Chuletas de cordero con patatas y ensalada', 'CN', 'R D', 30, 'cordero:150:p patata:270:c lechuga:100 tomate:120 ajo:5 aove:4', [
    'Corta {patata} en gajos y ásala a 210 °C con el aceite y romero. [[28]]',
    'Mientras, haz {cordero} en la sartén muy caliente con el ajo. [[6]]',
    'Sirve con la ensalada.'], { basicos: 'romero' }),
  N('T', 'Toda España', 't-setas-huevo', 'Revuelto de setas, gambas y espárragos', 'N', 'R', 15, 'huevo:112:p gambas:80 setas:180 esparrago:120 ajo:5 pan:85:c aove:10', [
    'Saltea las setas y los espárragos con el aceite. [[7]]',
    'Añade el ajo y {gambas}. [[2]]',
    'Echa {huevo} batido y retira antes de que cuaje del todo. [[1]]',
    'Sirve con {pan}.']),
  N('T', 'Toda España', 't-berenjenas-miel', 'Berenjenas con miel, yogur y pavo', 'N', 'F D', 30, 'berenjena:280 miel:10 pavo:130:p yogur:80 pan:60:c aove:12', [
    'Corta la berenjena en bastones, sálala, sécala y pásala por un poco de harina.',
    'Úntala con el aceite y hornéala a 220 °C hasta que cruja. [[20]]',
    'Haz {pavo} a la plancha. [[6]]',
    'Sirve la berenjena con {miel}, el yogur al lado y {pan}.'], { basicos: 'harina' }),

  // ——— Del mundo
  N('W', 'Italia', 'w-carbonara', 'Espaguetis a la carbonara', 'CN', 'R D', 20, 'espagueti:85:c huevo:112:p panceta:22 parmesano:22 lechuga:80', [
    'Cuece {espagueti} y guarda medio vaso del agua. [[9]]',
    'Tuesta {panceta} en su propia grasa. [[5]]',
    'Bate {huevo} con el queso rallado y mucha pimienta.',
    'Fuera del fuego, mezcla la pasta con la panceta, el huevo y un chorro del agua hasta que quede cremosa.',
    'Acompaña con las hojas verdes.']),
  N('W', 'Italia', 'w-lasana', 'Lasaña de carne y requesón', 'CN', 'E D', 60, 'lasana:65:c picada:110:p tomatetri:200 requeson:70 cebolla:70 zanahoria:60 mozzarella:30 espinaca:60 aove:3', [
    'Pocha la cebolla y la zanahoria con el aceite. Añade {picada} y dórala. [[12]]',
    'Echa {tomatetri} y orégano, y cuece. [[12]]',
    'Mezcla {requeson} con las espinacas picadas.',
    'Alterna capas de {lasana}, carne y requesón. Termina con la mozzarella.',
    'Hornea a 190 °C. [[28]]'], { basicos: 'orégano' }),
  N('W', 'Sicilia', 'w-norma', 'Pasta alla Norma', 'CN', 'F', 35, 'pasta:75:c berenjena:220 tomatetri:180 requeson:80 pavo:100:p ajo:5 aove:11', [
    'Corta la berenjena en dados y dórala con el aceite. [[12]]',
    'Añade el ajo y {tomatetri}, y cuece. [[12]]',
    'Mientras, cuece {pasta}. [[10]]',
    'Dora {pavo} en tiras. [[5]]',
    'Mezcla todo y reparte {requeson} por encima con albahaca.'], { basicos: 'albahaca seca' }),
  N('W', 'Nápoles', 'w-puttanesca', 'Espaguetis alla puttanesca con atún', 'CN', 'R', 20, 'espagueti:80:c atun:110:p tomatetri:180 aceituna:25 ajo:6 aove:9', [
    'Cuece {espagueti}. [[9]]',
    'Dora el ajo con el aceite y guindilla. Añade {tomatetri}, las aceitunas y una cucharada de alcaparras. [[10]]',
    'Incorpora {atun} y mezcla con la pasta.'], { basicos: 'guindilla, alcaparras' }),
  N('W', 'Italia', 'w-caprese-burrata', 'Ensalada de burrata, tomate y pavo', 'N', 'R D', 10, 'burrata:75 tomate:250 pavococido:70:p pan:85:c lechuga:60 aove:6', [
    'Corta el tomate y sálalo.',
    'Tuesta {pan}. [[3]]',
    'Monta el plato con las hojas verdes, el tomate, el pavo y la burrata abierta en el centro.',
    'Aliña con el aceite y pimienta.']),
  N('W', 'Italia', 'w-gnocchi-pesto', 'Gnocchi al pesto con salmón', 'CN', 'R D', 15, 'gnocchi:190:c salmon:120:p pesto:18 judia:150', [
    'Cuece {judia}. [[8]]',
    'Mientras, haz {salmon} en la sartén y desmígalo. [[7]]',
    'Cuece {gnocchi} hasta que floten. [[3]]',
    'Mezcla todo con {pesto} y un poco del agua.']),
  N('W', 'Italia', 'w-minestrone', 'Minestrone con alubias y pavo', 'CN', 'F', 35, 'alubia:140 pasta:35:c calabacin:120 zanahoria:80 puerro:70 tomatetri:100 pavo:110:p parmesano:12 caldo:450 aove:10', [
    'Pocha el puerro y la zanahoria con el aceite. [[8]]',
    'Añade el calabacín, {tomatetri}, {caldo} y {pavo} en dados. [[12]]',
    'Echa {pasta} y {alubia}. [[10]]',
    'Sirve con el queso rallado.'], { tag: 'legumbre' }),
  N('W', 'Italia', 'w-piccata', 'Pollo al limón con pasta', 'CN', 'R', 20, 'pollo:160:p espagueti:70:c limon:60 mantequilla:9 ajo:4 espinaca:120 parmesano:12 aove:3', [
    'Cuece {espagueti}. [[9]]',
    'Pasa {pollo} en filetes finos por harina y dóralo con el aceite. [[6]]',
    'Añade el ajo, el zumo de limón, una cucharada de alcaparras y un cazo del agua de la pasta. [[2]]',
    'Liga con la mantequilla, echa las espinacas y mezcla con la pasta y el queso.'], { basicos: 'harina, alcaparras' }),
  N('W', 'Grecia', 'w-gyros', 'Pita de pollo con tzatziki', 'CN', 'F D', 25, 'pollo:150:p pita:120:c yogur:90 pepino:120 tomate:100 cebolla:30 lechuga:50 ajo:3 limon:15 aove:9', [
    'Mezcla {pollo} en tiras con orégano, pimentón, limón y la mitad del aceite.',
    'Ralla el pepino, escúrrelo y mézclalo con el yogur, el ajo y sal.',
    'Dora el pollo a fuego fuerte. [[7]]',
    'Calienta {pita} y rellena con el pollo, el tomate, la cebolla, la lechuga y la salsa. [[2]]'], { basicos: 'orégano, pimentón' }),
  N('W', 'Grecia', 'w-griega', 'Ensalada griega con garbanzos y pita', 'CN', 'R', 12, 'garbanzo:170:p feta:45 pepino:150 tomate:200 aceituna:20 cebolla:30 pita:60:c aove:7', [
    'Corta el pepino, el tomate y la cebolla.',
    'Mezcla con {garbanzo}, las aceitunas, el aceite, vinagre y orégano.',
    'Pon {feta} en bloque encima y sirve con {pita} caliente. [[2]]'], { basicos: 'orégano, vinagre', tag: 'legumbre' }),
  N('W', 'Grecia', 'w-moussaka', 'Moussaka ligera', 'CN', 'E D', 60, 'berenjena:250 picada:120:p patata:200:c tomatetri:150 yogur:100 huevo:56 cebolla:70 fundir:15 aove:6', [
    'Asa la berenjena y {patata} en rodajas con el aceite a 210 °C. [[22]]',
    'Dora {picada} con la cebolla, canela y orégano. Añade {tomatetri}. [[15]]',
    'Bate el yogur con el huevo y nuez moscada.',
    'Monta capas, cubre con el yogur y el queso, y gratina. [[18]]'], { basicos: 'canela, orégano, nuez moscada' }),
  N('W', 'Oriente Medio', 'w-shawarma', 'Bol de shawarma de pollo', 'CN', 'F', 30, 'contramuslo:160:p cuscus:65:c tahini:12 yogur:60 tomate:120 pepino:120 cebolla:40 limon:20 ajo:4 aove:3', [
    'Mezcla {contramuslo} en tiras con comino, pimentón, canela, ajo y la mitad del limón. Dóralo con el aceite. [[10]]',
    'Hidrata {cuscus} con la misma cantidad de agua hirviendo. [[5]]',
    'Bate {tahini} con el yogur, el resto del limón y agua.',
    'Monta el bol con las verduras en dados y la salsa.'], { basicos: 'comino, pimentón, canela' }),
  N('W', 'Oriente Medio', 'w-falafel', 'Falafel al horno en pita', 'CN', 'F', 40, 'garbanzo:220:p pita:60:c cebolla:50 ajo:5 panrallado:10 yogur:80 huevo:56 tomate:120 lechuga:50 aove:7', [
    'Tritura {garbanzo} muy secos con la cebolla, el ajo, comino, perejil seco, {huevo} y {panrallado}. No busques un puré fino.',
    'Haz bolas, úntalas con el aceite y hornéalas a 210 °C. [[24]]',
    'Mezcla el yogur con limón o vinagre y comino.',
    'Rellena {pita} con el falafel, la verdura y la salsa.'], { basicos: 'comino, perejil seco', tag: 'legumbre' }),
  N('W', 'Marruecos', 'w-tajine', 'Tajín de pollo con dátiles y almendras', 'CN', 'E D', 45, 'contramuslo:160:p cuscus:55:c datil:25 almendra:12 zanahoria:120 cebolla:90 ajo:4 caldo:250 aove:5', [
    'Dora {contramuslo} con el aceite, comino, canela y jengibre molido. [[8]]',
    'Añade la cebolla, el ajo y la zanahoria. [[6]]',
    'Echa {caldo} y {datil}, y guisa tapado. [[22]]',
    'Hidrata {cuscus} con agua hirviendo. [[5]]',
    'Sirve con {almendra} tostadas.'], { basicos: 'comino, canela, jengibre molido' }),
  N('W', 'India', 'w-tikka', 'Pollo tikka masala', 'CN', 'D E', 40, 'pollo:160:p arroz:70:c yogur:60 tomatetri:150 nata:35 cebolla:90 ajo:6 aove:7', [
    'Mezcla {pollo} en dados con el yogur, garam masala o curry y sal. Reposa. [[10]]',
    'Dóralo a fuego fuerte con la mitad del aceite. [[6]]',
    'Pocha la cebolla y el ajo, y añade más especias y {tomatetri}. [[14]]',
    'Mientras, cuece {arroz}. [[16]]',
    'Echa {nata} y el pollo, y cuece suave. [[5]]',
    'Sirve con el arroz.'], { basicos: 'garam masala o curry' }),
  N('W', 'India', 'w-butter', 'Butter chicken ligero', 'CN', 'D', 35, 'contramuslo:160:p arroz:68:c tomatetri:160 yogur:70 mantequilla:10 cebolla:80 ajo:6', [
    'Dora {contramuslo} en trozos con la mitad de la mantequilla. [[8]]',
    'Pocha la cebolla y el ajo con curry y pimentón. [[8]]',
    'Mientras, cuece {arroz}. [[16]]',
    'Añade {tomatetri}, cuece y tritura. [[10]]',
    'Incorpora el pollo, el resto de la mantequilla y el yogur, sin que hierva. [[5]]',
    'Sirve con el arroz.'], { basicos: 'curry, pimentón' }),
  N('W', 'India', 'w-dal', 'Dal de lentejas con coco y huevo', 'CN', 'F', 30, 'lenteja:220 coco:70 tomatetri:100 espinaca:100 cebolla:80 ajo:6 arroz:45:c huevo:112:p aove:3', [
    'Pocha la cebolla y el ajo con el aceite, comino, cúrcuma y curry. [[8]]',
    'Mientras, cuece {arroz} y, aparte, {huevo}. [[16]]',
    'Añade {tomatetri}, {lenteja} y {coco}, y cuece aplastando un poco. [[12]]',
    'Echa las espinacas.',
    'Sirve con el arroz y el huevo.'], { basicos: 'comino, cúrcuma, curry', tag: 'legumbre' }),
  N('W', 'India', 'w-aloo-gobi', 'Coliflor y patata con especias y tofu', 'CN', 'F', 35, 'coliflor:250 patata:220:c tofu:170:p guisante:60 cebolla:70 tomatetri:80 ajo:5 yogur:60 aove:6', [
    'Dora {tofu} en dados con la mitad del aceite. [[8]]',
    'Pocha la cebolla con el ajo, comino, cúrcuma y curry. [[6]]',
    'Añade {patata} y la coliflor en trozos pequeños, {tomatetri} y medio vaso de agua. Tapa. [[18]]',
    'Junta los guisantes y el tofu, y sirve con el yogur. [[4]]'], { basicos: 'comino, cúrcuma, curry' }),
  N('W', 'Tailandia', 'w-pad-thai', 'Pad thai de gambas', 'CN', 'R D', 20, 'noodles:72:c gambas:150:p huevo:56 zanahoria:70 repollo:80 cacahuete:12 soja:15 miel:6 limon:25 aove:8', [
    'Remoja {noodles} y escúrrelos. [[4]]',
    'Mezcla {soja}, {miel} y el limón.',
    'Saltea {gambas} con el aceite y resérvalas. [[2]]',
    'Saltea las verduras en tiras, haz un hueco y cuaja {huevo}. [[4]]',
    'Junta todo con la salsa y {cacahuete}. [[2]]']),
  N('W', 'Tailandia', 'w-curry-verde', 'Curry de merluza y judías con coco', 'CN', 'F', 30, 'merluza:190:p arroz:68:c coco:100 judia:150 calabacin:120 ajo:5 limon:20 aove:4', [
    'Cuece {arroz}. [[16]]',
    'Mientras, saltea el ajo con el aceite, curry y jengibre molido. Añade {coco} y medio vaso de agua. [[3]]',
    'Echa {judia} y el calabacín. [[8]]',
    'Mete {merluza} en trozos y cuece suave. [[5]]',
    'Termina con limón.'], { basicos: 'curry, jengibre molido' }),
  N('W', 'Laos y Tailandia', 'w-larb', 'Larb de pollo en hojas de lechuga', 'CN', 'R', 20, 'pollopicado:160:p arroz:70:c lechuga:120 cebolla:40 limon:35 soja:12 pepino:100 aove:6', [
    'Cuece {arroz}. [[16]]',
    'Mientras, saltea {pollopicado} con el aceite hasta que esté suelto y dorado. [[7]]',
    'Fuera del fuego añade {soja}, el limón, la cebolla muy fina y guindilla.',
    'Sirve en hojas de lechuga con el arroz y el pepino.'], { basicos: 'guindilla' }),
  N('W', 'Vietnam', 'w-bun-cha', 'Ensalada vietnamita de noodles con cerdo', 'CN', 'R', 20, 'cerdo:150:p noodles:70:c lechuga:80 zanahoria:80 pepino:120 cacahuete:10 soja:15 miel:7 limon:25 ajo:3 aove:7', [
    'Corta {cerdo} fino y mézclalo con la mitad de la soja, la miel y el ajo.',
    'Remoja {noodles} y enfríalos. [[4]]',
    'Dora el cerdo con el aceite a fuego fuerte. [[5]]',
    'Mezcla el resto de la soja con el limón y agua, y aliña los noodles con las verduras. Termina con {cacahuete}.']),
  N('W', 'Corea', 'w-bibimbap', 'Bibimbap de ternera', 'CN', 'D', 30, 'ternera:120:p arroz:72:c huevo:56 espinaca:100 zanahoria:80 calabacin:100 soja:15 ajo:4 miel:4 aove:7', [
    'Cuece {arroz}. [[16]]',
    'Mezcla {ternera} en tiras con {soja}, la miel y el ajo.',
    'Saltea con el aceite las espinacas, la zanahoria y el calabacín, por separado. [[8]]',
    'Dora la ternera. [[3]]',
    'Monta el bol, pon {huevo} a la plancha encima y añade sésamo y guindilla.'], { basicos: 'sésamo, guindilla' }),
  N('W', 'Corea', 'w-bulgogi', 'Ternera al estilo bulgogi en hojas verdes', 'CN', 'R D', 20, 'ternera:150:p arroz:72:c soja:18 miel:8 ajo:6 pera:50 lechuga:100 pepino:100 aove:8', [
    'Tritura la pera con {soja}, {miel} y el ajo. Mezcla con {ternera} en tiras y reposa. [[10]]',
    'Mientras, cuece {arroz}. [[16]]',
    'Dora la carne a fuego muy fuerte con el aceite. [[4]]',
    'Envuelve la carne y el arroz en las hojas, con el pepino.']),
  N('W', 'Japón', 'w-oyakodon', 'Oyakodon: arroz con pollo y huevo', 'CN', 'R', 20, 'contramuslo:120:p huevo:112 arroz:72:c cebolla:90 soja:18 miel:6 caldo:120 espinaca:80', [
    'Cuece {arroz}. [[16]]',
    'Mientras, hierve {caldo} con {soja}, la miel y la cebolla en tiras. [[4]]',
    'Añade {contramuslo} en trozos y cuece. [[7]]',
    'Vierte {huevo} batido, tapa y apaga cuando empiece a cuajar. [[1]]',
    'Sirve sobre el arroz con las espinacas salteadas.']),
  N('W', 'Japón', 'w-ramen', 'Ramen casero rápido con cerdo y huevo', 'CN', 'F D', 25, 'noodles:70:c cerdo:120:p huevo:56 setas:120 espinaca:80 caldo:500 soja:18 ajo:5 maiz:40 aove:9', [
    'Cuece {huevo} para que la yema quede cremosa. [[7]]',
    'Dora {cerdo} en lonchas finas y las setas con el aceite. [[6]]',
    'Hierve {caldo} con el ajo, jengibre molido y {soja}. Echa las espinacas al final. [[8]]',
    'Cuece {noodles} aparte. [[4]]',
    'Monta el bol con todo y {maiz}.'], { basicos: 'jengibre molido' }),
  N('W', 'China', 'w-ternera-brocoli', 'Ternera con brócoli', 'CN', 'R', 20, 'ternera:150:p brocoli:220 arroz:72:c soja:18 ajo:6 miel:4 aove:9', [
    'Cuece {arroz}. [[16]]',
    'Mientras, mezcla {ternera} en tiras con la mitad de {soja} y una cucharadita de harina de maíz.',
    'Saltea {brocoli} con un poco de agua y tapa. [[4]]',
    'Dora la carne a fuego fuerte con el aceite y el ajo. [[3]]',
    'Junta con el resto de la soja, jengibre molido y la miel.'], { basicos: 'jengibre molido, harina de maíz' }),
  N('W', 'China', 'w-arroz-frito', 'Arroz salteado con gambas y huevo', 'CN', 'R', 25, 'arroz:78:c gambas:130:p huevo:56 guisante:80 zanahoria:80 soja:14 ajo:4 aove:10', [
    'Cuece {arroz} y enfríalo rápido, extendido en una bandeja. Si es del día anterior, que haya estado en la nevera. [[16]]',
    'Mientras, cuaja {huevo} revuelto con un poco del aceite y resérvalo. [[1]]',
    'Saltea con el resto del aceite el ajo, la zanahoria en dados, los guisantes y {gambas}. [[5]]',
    'Añade el arroz y tuesta a fuego fuerte. [[4]]',
    'Termina con {soja} y el huevo.']),
  N('W', 'China', 'w-kung-pao', 'Pollo con cacahuete y pimientos', 'CN', 'R', 20, 'pollo:155:p arroz:70:c pimrojo:120 pimverde:80 cacahuete:16 soja:16 miel:5 ajo:5 aove:6', [
    'Cuece {arroz}. [[16]]',
    'Mientras, dora {pollo} en dados con el aceite. [[6]]',
    'Añade los pimientos, el ajo y guindilla. [[4]]',
    'Mezcla {soja}, la miel, {cacahuete}, vinagre y dos cucharadas de agua. Échalo y deja que espese. [[2]]'], { basicos: 'guindilla, vinagre' }),
  N('W', 'China', 'w-mapo', 'Tofu mapo con ternera', 'CN', 'R', 20, 'tofu:150:p picada:60 arroz:72:c puerro:80 soja:14 ajo:6 caldo:150 judia:100 aove:3', [
    'Cuece {arroz} y {judia}. [[16]]',
    'Mientras, dora {picada} con el aceite, el ajo, jengibre molido y guindilla. [[5]]',
    'Añade {soja}, {caldo} y {tofu} en dados. [[6]]',
    'Espesa con una cucharadita de harina de maíz disuelta en agua y echa el puerro muy fino. [[2]]'], { basicos: 'jengibre molido, guindilla, harina de maíz' }),
  N('W', 'México', 'w-tinga', 'Tostadas de tinga de pollo', 'CN', 'F D', 30, 'pollo:150:p tortillas:80:c tomatetri:120 cebolla:100 ajo:4 lechuga:60 aguacate:75 feta:15 aove:3', [
    'Cuece {pollo} y deshiláchalo. [[14]]',
    'Mientras, pocha la cebolla en tiras con el aceite. Añade el ajo, {tomatetri} y pimentón ahumado picante. [[10]]',
    'Mezcla el pollo con la salsa. [[4]]',
    'Tuesta {tortillas} hasta que crujan y móntalas con la lechuga, el pollo, el aguacate y el queso. [[4]]'], { basicos: 'pimentón ahumado' }),
  N('W', 'México', 'w-burrito-bowl', 'Bol de burrito con cerdo y alubias', 'CN', 'F', 30, 'cerdo:120:p alubiaroja:110 arroz:50:c maiz:50 tomate:120 cebolla:30 aguacate:75 limon:20 aove:4', [
    'Cuece {arroz} y mézclalo con la mitad del limón. [[16]]',
    'Dora {cerdo} en tiras con el aceite, comino y pimentón. [[6]]',
    'Calienta {alubiaroja}. [[3]]',
    'Pica el tomate y la cebolla con el resto del limón.',
    'Monta el bol con {maiz} y el aguacate.'], { basicos: 'comino, pimentón', tag: 'legumbre' }),
  N('W', 'México', 'w-tacos-pescado', 'Tacos de pescado con repollo', 'CN', 'R D', 20, 'merluza:180:p tortillas:80:c repollo:120 yogur:60 limon:25 aguacate:75 panrallado:10 aove:9', [
    'Mezcla el repollo muy fino con la mitad del limón y sal.',
    'Pasa {merluza} en tiras por {panrallado} con pimentón y comino, y dórala con el aceite. [[6]]',
    'Mezcla el yogur con el resto del limón.',
    'Calienta {tortillas} y monta los tacos con el aguacate en láminas.'], { basicos: 'pimentón, comino' }),
  N('W', 'Perú', 'w-lomo-saltado', 'Lomo saltado', 'CN', 'D', 30, 'ternera:150:p patata:200:c arroz:30 cebolla:100 tomate:160 pimrojo:60 soja:14 ajo:4 aove:10', [
    'Asa {patata} en bastones a 220 °C con la mitad del aceite. [[25]]',
    'Mientras, cuece {arroz}. [[16]]',
    'Saltea {ternera} en tiras a fuego muy fuerte y resérvala. [[2]]',
    'Saltea la cebolla, el pimiento y el tomate en gajos. [[3]]',
    'Junta todo con {soja} y un chorro de vinagre.'], { basicos: 'vinagre, comino' }),
  N('W', 'Perú', 'w-ceviche', 'Ceviche de gambas con boniato', 'CN', 'R', 25, 'gambas:200:p boniato:220:c limon:90 cebolla:50 maiz:50 aguacate:75 lechuga:40', [
    'Cuece {boniato}. [[18]]',
    'Mientras, cuece {gambas} un par de minutos, enfríalas y mézclalas con el limón, la cebolla en tiras finas, sal y guindilla. [[10]]',
    'Sirve sobre las hojas verdes con el boniato, {maiz} y el aguacate.'], { basicos: 'guindilla' }),
  N('W', 'Hawái', 'w-poke', 'Poke de atún con mango', 'CN', 'R D', 25, 'atunfresco:150:p arroz:70:c mango:100 pepino:100 aguacate:75 soja:15 zanahoria:50', [
    'Cuece {arroz} y templa. [[16]]',
    'Haz {atunfresco} en dados en la sartén hasta que esté hecho por dentro, y mézclalo con {soja} y sésamo. [[4]]',
    'Monta el bol con {mango}, el pepino, la zanahoria y el aguacate.'], { basicos: 'sésamo' }),
  N('W', 'Estados Unidos', 'w-smash-burger', 'Smash burger con patatas asadas', 'CN', 'D', 35, 'picada:130:p burgerpan:55 fundir:20 patata:180:c cebolla:50 lechuga:40 tomate:80 aove:5', [
    'Asa {patata} en bastones a 220 °C con el aceite y pimentón. [[26]]',
    'Haz dos bolas con {picada} y aplástalas en la sartén muy caliente con la cebolla en tiras finas. [[3]]',
    'Dales la vuelta, pon el queso y deja que se funda. [[1]]',
    'Tuesta {burgerpan} y monta con la lechuga, el tomate, mostaza y pepinillo.'], { basicos: 'pimentón, mostaza, pepinillos' }),
  N('W', 'Luisiana', 'w-jambalaya', 'Jambalaya de pollo y gambas', 'CN', 'E D', 40, 'arroz:72:c contramuslo:90:p gambas:90 chorizo:12 pimrojo:80 pimverde:60 cebolla:70 tomatetri:100 ajo:5 caldo:300 aove:4', [
    'Dora {contramuslo} en trozos y {chorizo} con el aceite. [[7]]',
    'Pocha la cebolla, los pimientos y el ajo con pimentón, tomillo y guindilla. [[8]]',
    'Añade {tomatetri}, {arroz} y {caldo}. Cuece tapado. [[17]]',
    'Pon {gambas} encima y deja que se hagan con el vapor. [[4]]'], { basicos: 'pimentón, tomillo, guindilla' }),
  N('W', 'Francia', 'w-ratatouille', 'Ratatouille con lubina', 'CN', 'F D', 45, 'lubina:180:p calabacin:150 berenjena:150 tomate:160 pimrojo:80 cebolla:60 patata:200:c ajo:5 aove:11', [
    'Corta la berenjena, el calabacín, el tomate, el pimiento, la cebolla y {patata} en rodajas finas y colócalas en una fuente.',
    'Aliña con el ajo, tomillo, sal y dos tercios del aceite. Hornea a 200 °C. [[35]]',
    'Haz {lubina} a la plancha con el resto. [[6]]',
    'Sirve el pescado sobre la verdura.'], { basicos: 'tomillo' }),
  N('W', 'Francia', 'w-nicoise', 'Ensalada nizarda', 'CN', 'F', 25, 'patata:240:c judia:150 atun:90:p huevo:56 tomate:160 aceituna:25 lechuga:60 aove:10', [
    'Cuece {patata} y {huevo}. Añade {judia} a mitad de cocción. [[18]]',
    'Mezcla el aceite con mostaza y vinagre.',
    'Monta la ensalada con el tomate, {atun}, las aceitunas y las hojas verdes, y aliña.'], { basicos: 'mostaza, vinagre' }),
  N('W', 'Europa del Este', 'w-stroganoff', 'Ternera stroganoff', 'CN', 'D', 30, 'ternera:150:p champinon:200 cebolla:80 yogur:80 pasta:70:c caldo:120 mantequilla:10', [
    'Cuece {pasta}. [[10]]',
    'Dora {ternera} en tiras con la mitad de la mantequilla y resérvala. [[2]]',
    'Saltea la cebolla y los champiñones con el resto. [[9]]',
    'Añade pimentón, mostaza y {caldo}, y reduce. [[4]]',
    'Fuera del fuego mezcla el yogur y la carne, y sirve con la pasta.'], { basicos: 'pimentón, mostaza' }),
  N('W', 'Norte y este de Europa', 'w-salmon-remolacha', 'Salmón con remolacha, patata y eneldo', 'CN', 'F', 30, 'salmon:140:p patata:250:c remolacha:130 yogur:80 lechuga:50 limon:15', [
    'Cuece {patata}. [[18]]',
    'Haz {salmon} al horno a 200 °C. [[11]]',
    'Mezcla el yogur con eneldo, limón y mostaza.',
    'Sirve el salmón con la patata, la remolacha en dados, las hojas verdes y la salsa.'], { basicos: 'eneldo seco, mostaza' }),
  N('W', 'Cocina vegetal', 'w-bolonesa-soja', 'Boloñesa de soja', 'CN', 'F', 30, 'sojatex:45:p espagueti:70:c tomatetri:220 zanahoria:80 cebolla:80 ajo:5 parmesano:15 soja:8 aove:11', [
    'Hidrata {sojatex} en agua caliente y escúrrela. [[10]]',
    'Mientras, pocha la cebolla, la zanahoria y el ajo con el aceite. [[10]]',
    'Dora la soja con {soja} y orégano. Añade {tomatetri} y cuece. [[14]]',
    'Mientras, cuece {espagueti} y sirve con el queso. [[9]]'], { basicos: 'orégano' }),

  // ——— Desayunos y meriendas nuevos
  N('V', 'Avena horneada, muy popular en redes', 'vd-baked-oats', 'Avena al horno con plátano y chocolate', 'D', 'D', 30, 'avena:55:c huevo:56 batido:150:p platano:110 chocolate:10', [
    'Tritura {avena}, {huevo}, {batido} y el plátano con media cucharadita de levadura.',
    'Viértelo en un molde, reparte {chocolate} en trozos y hornea a 180 °C. [[22]]'], { basicos: 'levadura' }),
  N('V', 'Avena nocturna, viral en redes', 'vd-overnight', 'Avena nocturna de frambuesa y chía', 'D', 'R', 5, 'avena:55:c yogur:125 batido:120:p leche:80 chia:10 frambuesa:80 miel:5', [
    'La noche anterior mezcla {avena}, el yogur, {batido}, la leche y {chia}. Guarda en la nevera.',
    'Por la mañana añade las frambuesas y la miel.']),
  N('V', 'Pudin de chía, viral en redes', 'vd-chia', 'Pudin de chía con mango', 'D', 'R', 5, 'chia:22 leche:150 batido:150:p mango:150 avena:30:c', [
    'La noche anterior mezcla {chia} con la leche y {batido}. Remueve otra vez a los diez minutos.',
    'Por la mañana añade {mango} y {avena} tostada.']),
  N('V', 'Tostada de yogur al horno, viral en TikTok', 'vd-custard-toast', 'Tostada de yogur y arándanos', 'D', 'F D', 15, 'pan:90:c griego:80 huevo:56:p arandano:70 miel:6', [
    'Bate {griego} con {huevo} y la miel.',
    'Aplasta el centro de {pan}, rellénalo con la mezcla y pon los arándanos encima.',
    'Hornea a 190 °C hasta que cuaje. [[11]]']),
  N('V', 'Tostada de cottage, viral en redes', 'vd-cottage-toast', 'Tostada de cottage, aguacate y huevo', 'D', 'R', 10, 'pan:80:c cottage:100 aguacate:75 huevo:56:p cherry:80', [
    'Cuece {huevo}. [[7]]',
    'Tuesta {pan} y reparte {cottage}, el aguacate, los cherrys y el huevo. Termina con pimienta.']),
  N('V', 'Tostada estilo bagel, muy popular en redes', 'vd-salmon-toast', 'Tostada de salmón ahumado y queso', 'D', 'R', 6, 'pan:90:c untar:30 ahumado:50:p pepino:60 naranja:220', [
    'Tuesta {pan} y úntalo con el queso.',
    'Añade {ahumado}, el pepino en láminas y eneldo. Acompaña con la naranja.'], { basicos: 'eneldo seco' }),
  N('W', 'Estados Unidos', 'wd-tortitas', 'Tortitas de avena y plátano', 'D', 'F D', 15, 'avena:50:c huevo:112:p platano:110 batido:100 fresa:80', [
    'Tritura {avena}, {huevo} y el plátano.',
    'Haz tortitas en una sartén antiadherente. [[6]]',
    'Sirve con {batido} y las fresas.']),
  N('W', 'Francia', 'wd-torrija', 'Tostadas francesas con manzana', 'D', 'D', 15, 'pan:85:c huevo:56:p leche:80 manzana:180 batido:120 mantequilla:4', [
    'Bate {huevo} con la leche y canela, y empapa {pan}.',
    'Dóralo con la mantequilla por los dos lados. [[6]]',
    'Saltea la manzana en gajos con canela. [[5]]',
    'Sirve con {batido}.'], { basicos: 'canela' }),
  N('T', 'Toda España', 'td-tomate-queso', 'Pan con tomate y queso fresco', 'D', 'R', 5, 'pan:95:c tomate:120 fresco:70:p aove:8 kiwi:100', [
    'Tuesta {pan}, frota o ralla el tomate por encima y echa el aceite.',
    'Añade {fresco} y orégano. Acompaña con el kiwi.'], { basicos: 'orégano' }),
  N('W', 'México', 'wd-burrito', 'Burrito de desayuno', 'D', 'F', 12, 'huevo:112:p tortillas:40:c alubiaroja:60 tomate:60 fundir:10 aove:3', [
    'Calienta {alubiaroja} con comino y aplástalas un poco. [[2]]',
    'Haz {huevo} revueltos con el aceite. [[2]]',
    'Rellena {tortillas} con todo, el tomate y el queso, y tuesta. [[2]]'], { basicos: 'comino' }),
  N('W', 'Escocia', 'wd-porridge-cacao', 'Gachas de avena con cacao y pera', 'D', 'F', 8, 'avena:55:c leche:250 cacao:8 pera:170 batido:80:p', [
    'Cuece {avena} con la leche y {cacao}, sin parar de remover. [[5]]',
    'Sirve con {batido} y la pera en dados.']),
  N('V', 'Yogur griego con galleta y café, viral en 2026', 'vm-tiramisu', 'Tiramisú de yogur', 'M', 'R D', 5, 'griego:150:p avena:20:c cacao:4 miel:6', [
    'Mezcla {avena} con una cucharada de café.',
    'Mezcla {griego} con la miel y ponlo encima. Espolvorea {cacao}. Mejor tras un rato en la nevera.'], { basicos: 'café' }),
  N('V', 'Dátiles rellenos, muy populares en redes', 'vm-datiles', 'Dátiles con crema de cacahuete y yogur', 'M', 'R D', 5, 'datil:35:c cacahuete:15 batido:180:p chocolate:5', [
    'Rellena {datil} con la crema de cacahuete y ralla {chocolate} por encima.',
    'Acompaña con {batido}.']),
  N('V', 'Cottage con fruta, muy popular en redes', 'vm-cottage-pina', 'Cottage con piña y pistachos', 'M', 'R', 3, 'cottage:180:p pina:150:c pistacho:12', [
    'Sirve {cottage} con {pina} en dados y los pistachos.']),
  N('V', 'Racimos de yogur y chocolate, virales en TikTok', 'vm-racimos', 'Racimos helados de yogur y fresa', 'M', 'D', 10, 'griego:140:p fresa:120:c chocolate:14 miel:4', [
    'Mezcla {griego} con las fresas picadas y la miel. Haz montoncitos y congélalos dos horas.',
    'Derrite {chocolate} y báñalos.']),
  N('W', 'Oriente Medio', 'wm-pita-hummus', 'Pita con hummus y pepino', 'M', 'R', 4, 'pita:60:c hummus:35 pepino:100 pavococido:45:p', [
    'Calienta {pita}, úntala con {hummus} y rellénala con el pepino y {pavococido}.']),
  N('T', 'Toda España', 'tm-requeson', 'Requesón con miel y nueces', 'M', 'R D', 3, 'requeson:140:p miel:10 nuez:10 mandarina:100:c', [
    'Sirve {requeson} con {miel}, las nueces y la mandarina.']),
  N('W', 'India', 'wm-lassi', 'Lassi de mango', 'M', 'R', 4, 'kefir:250:p mango:150:c almendra:10', [
    'Tritura {kefir} con {mango} y sirve con las almendras.'])
  ];
};
