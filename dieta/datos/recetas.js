// Recetas para una persona. Ingredientes «alimento:gramos:papel».
// Papel p = proteína principal, c = hidrato principal (los dos se ajustan a tus objetivos); sin papel = fijo.
// En los pasos, {alimento} se sustituye por la cantidad calculada y [[12]] crea un temporizador de 12 minutos.
// Estilos: R rápida · F fácil · E elaborada · D para disfrutar
import ampliacion, { ORIGENES } from './ampliacion.js';
import masCasa from './mas-casa.js';
import masMundo from './mas-mundo.js';
import masDulce from './mas-dulce.js';
import masAire from './mas-aire.js';
import caprichos from './caprichos.js';
export { ORIGENES };
const R = (id, nombre, m, estilo, min, ing, pasos, extra = {}) => ({
  id, nombre, m, estilo, min, pasos, ...extra,
  ing: ing.split(' ').map(x => { const [k, g, r] = x.split(':'); return { k, g: +g, r: r || '' }; })
});
export const ESTILOS = { F: 'Fácil', R: 'Rápida', E: 'Elaborada', D: 'Para disfrutar' };
export const RECETAS = [
  // ——— Ave
  R('pollo-arroz', 'Pollo a la plancha con arroz y brócoli', 'CN', 'F', 25, 'pollo:170:p arroz:75:c brocoli:200 ajo:5 aove:12 limon:30', [
    'Cuece {arroz} en agua con sal hasta que esté tierno. [[16]]',
    'Mientras, separa {brocoli} en ramilletes y cuécelo al vapor. Tiene que quedar firme. [[5]]',
    'Salpimienta {pollo} y dóralo en la sartén muy caliente con la mitad del aceite. [[7]]',
    'Dora el ajo laminado en el resto del aceite, saltea el brócoli un minuto y sirve todo con un chorro de limón.']),
  R('pollo-curry', 'Pollo al curry con coco y arroz', 'CN', 'D E', 40, 'pollo:170:p arroz:70:c coco:100 cebolla:80 pimrojo:120 zanahoria:60 ajo:5 aove:8', [
    'Pica cebolla, ajo, pimiento y zanahoria. Póchalos a fuego medio con el aceite y una pizca de sal. [[12]]',
    'Mientras, pon a cocer {arroz}. [[16]]',
    'Añade {pollo} en dados y una cucharada de curry. Remueve hasta que el pollo cambie de color. [[4]]',
    'Vierte {coco} y cuece a fuego suave hasta que la salsa espese. [[10]]',
    'Prueba de sal y sirve sobre el arroz.'], { basicos: 'curry' }),
  R('wok-pollo', 'Noodles salteados con pollo y verduras', 'CN', 'R', 15, 'pollo:160:p noodles:70:c pimrojo:100 calabacin:120 zanahoria:60 soja:15 ajo:5 aove:10', [
    'Remoja {noodles} en agua hirviendo y escúrrelos. [[4]]',
    'Corta {pollo} y las verduras en tiras finas.',
    'Saltea el pollo a fuego fuerte y resérvalo. [[4]]',
    'Saltea las verduras con el ajo. Que sigan crujientes. [[4]]',
    'Junta todo con {soja}, dale un minuto más y sirve.']),
  R('fajitas', 'Fajitas de pollo con pimientos y aguacate', 'CN', 'D', 25, 'pollo:160:p tortillas:80:c pimrojo:120 pimverde:80 cebolla:80 aguacate:75 limon:30 aove:8', [
    'Corta {pollo}, los pimientos y la cebolla en tiras.',
    'Saltea las verduras a fuego fuerte con el aceite. [[8]]',
    'Añade el pollo con comino, pimentón y sal. [[6]]',
    'Machaca {aguacate} con el zumo de limón y sal.',
    'Calienta {tortillas} en una sartén seca y monta las fajitas.'], { basicos: 'comino, pimentón' }),
  R('contramuslo-horno', 'Contramuslos al horno con patatas y zanahoria', 'CN', 'F', 55, 'contramuslo:190:p patata:280:c zanahoria:100 cebolla:80 ajo:6 limon:30 aove:10', [
    'Calienta el horno a 200 °C.',
    'Corta {patata}, la zanahoria y la cebolla en trozos parecidos. Mezcla con el aceite, sal y orégano.',
    'Hornea las verduras solas primero. [[20]]',
    'Pon encima {contramuslo} salpimentado, con el ajo y el limón, y hornea hasta que se dore. [[25]]'], { basicos: 'orégano' }),
  R('ensalada-pollo', 'Ensalada completa de pollo, queso y pan tostado', 'CN', 'R', 15, 'pollo:150:p pan:80:c lechuga:120 cherry:120 parmesano:20 limon:20 aove:12', [
    'Dora {pollo} en tiras con unas gotas de aceite. [[6]]',
    'Tuesta {pan} en dados.',
    'Mezcla el limón con el resto del aceite, sal y pimienta.',
    'Monta la ensalada, reparte el queso en virutas y aliña justo antes de comer.']),
  R('pavo-boniato', 'Pavo con boniato asado y judías verdes', 'CN', 'F', 35, 'pavo:170:p boniato:260:c judia:200 ajo:5 aove:12', [
    'Corta {boniato} en gajos, úntalo con la mitad del aceite y ásalo a 200 °C. [[28]]',
    'Mientras, cuece {judia} en agua con sal. [[9]]',
    'Haz {pavo} a la plancha. [[6]]',
    'Saltea las judías con el ajo y sirve.']),
  R('coliflor-pollo', 'Bandeja de coliflor y pollo al pimentón', 'CN', 'F', 45, 'contramuslo:180:p coliflor:300 garbanzo:130:c cebolla:80 aove:12 limon:30', [
    'Calienta el horno a 210 °C.',
    'Mezcla en la bandeja la coliflor en ramilletes, {garbanzo}, la cebolla, el aceite, pimentón y sal.',
    'Coloca encima {contramuslo} y hornea hasta que todo esté dorado. [[32]]',
    'Termina con limón.'], { basicos: 'pimentón', tag: 'legumbre' }),
  R('risotto', 'Arroz meloso de champiñones y pollo', 'CN', 'D E', 40, 'arroz:80:c pollo:140:p champinon:180 cebolla:70 parmesano:25 caldo:350 ajo:5 aove:8', [
    'Calienta el caldo y tenlo cerca.',
    'Pocha la cebolla y el ajo, y saltea los champiñones hasta que pierdan el agua. [[10]]',
    'Añade {pollo} en dados y después {arroz}. Remueve un par de minutos. [[2]]',
    'Ve echando caldo poco a poco, removiendo, hasta que el arroz esté cremoso. [[18]]',
    'Fuera del fuego, mezcla el queso rallado y deja reposar. [[2]]']),
  R('crema-pavo', 'Crema de calabaza con taquitos de pavo', 'N', 'F', 30, 'calabaza:300 puerro:80 zanahoria:60 patata:120:c pavo:140:p pan:40 aove:10', [
    'Rehoga el puerro con el aceite. [[4]]',
    'Añade la calabaza, la zanahoria y {patata} en trozos, cubre de agua y cuece. [[20]]',
    'Dora {pavo} en taquitos con sal y pimienta. [[5]]',
    'Tritura la crema y sírvela con el pavo y el pan tostado.']),
  // ——— Pasta y carne
  R('bolonesa', 'Espaguetis con boloñesa casera', 'C', 'D E', 50, 'picada:130:p espagueti:80:c tomatetri:200 cebolla:80 zanahoria:70 ajo:5 parmesano:15 aove:8', [
    'Pica muy fino cebolla, zanahoria y ajo, y póchalos con el aceite. [[10]]',
    'Sube el fuego y dora {picada} hasta que suelte los jugos. [[6]]',
    'Añade {tomatetri}, sal y orégano, y cuece a fuego muy suave. [[25]]',
    'Al final, mientras la salsa se hace, cuece {espagueti} y mézclalo con ella y un poco de su agua. [[10]]',
    'Sirve con el queso.'], { basicos: 'orégano' }),
  R('ternera-plancha', 'Ternera a la plancha con patatas y pimientos', 'CN', 'R', 20, 'ternera:160:p patata:280:c pimverde:120 pimrojo:80 aove:12', [
    'Pincha {patata} y hazla al microondas tapada, a trozos. [[9]]',
    'Mientras, asa los pimientos en la sartén con la mitad del aceite. [[8]]',
    'Dora las patatas en esa misma sartén. [[4]]',
    'Haz {ternera} a fuego muy fuerte, uno o dos minutos por lado. [[3]]']),
  R('guiso-ternera', 'Guiso de ternera con patatas y zanahoria', 'C', 'E', 95, 'guiso:160:p patata:260:c zanahoria:100 cebolla:90 tomatetri:80 guisante:60 ajo:5 caldo:250 aove:10', [
    'Dora {guiso} a fuego fuerte con el aceite y resérvalo. [[6]]',
    'Pocha cebolla, ajo y zanahoria en la misma olla. [[10]]',
    'Añade el tomate, la carne, el caldo y una hoja de laurel. Tapa y cuece a fuego suave. [[50]]',
    'Incorpora {patata} en trozos y cuece hasta que se deshaga un poco. [[22]]',
    'Echa los guisantes y deja reposar. [[4]]'], { basicos: 'laurel' }),
  R('hamburguesa', 'Hamburguesa casera con boniato al horno', 'CN', 'D', 35, 'picada:150:p pan:80:c boniato:160 lechuga:40 tomate:80 cebolla:40 aove:8', [
    'Corta el boniato en bastones, mézclalo con el aceite y hornéalo a 210 °C. [[25]]',
    'Forma la hamburguesa con {picada}, sal y pimienta, sin apretar mucho.',
    'Hazla a la plancha hasta que esté cocinada por dentro. [[8]]',
    'Tuesta {pan} y monta con lechuga, tomate y cebolla.']),
  R('cerdo-champinon', 'Lomo de cerdo con salsa de champiñones y arroz', 'CN', 'E', 35, 'cerdo:170:p arroz:70:c champinon:200 cebolla:70 leche:80 ajo:5 aove:10', [
    'Pon a cocer {arroz}. [[16]]',
    'Mientras, marca {cerdo} por todos los lados y resérvalo. [[7]]',
    'En la misma sartén, dora cebolla, ajo y champiñones. [[10]]',
    'Añade la leche y reduce a fuego suave hasta que ligue. [[5]]',
    'Devuelve la carne a la salsa y termina de cocinarla. [[3]]']),
  R('berenjena-rellena', 'Berenjenas rellenas de ternera', 'CN', 'E D', 60, 'berenjena:320 picada:130:p arroz:45:c tomatetri:120 cebolla:80 mozzarella:40 ajo:5 aove:8', [
    'Abre las berenjenas, haz cortes en la carne y ásalas a 200 °C. [[25]]',
    'Mientras, pon a cocer {arroz}. [[16]]',
    'Sofríe cebolla y ajo, dora {picada} y añade el tomate. [[12]]',
    'Vacía las berenjenas, mezcla su carne con el relleno y el arroz, y vuelve a llenarlas.',
    'Cubre con la mozzarella y gratina. [[8]]']),
  R('chili', 'Chili de ternera y alubias', 'CN', 'E D', 50, 'picada:110:p alubiaroja:160:c arroz:35 tomatetri:180 cebolla:80 pimrojo:100 ajo:5 aove:8', [
    'Pocha cebolla, pimiento y ajo con el aceite. [[10]]',
    'Dora {picada} con comino y pimentón. [[6]]',
    'Añade {tomatetri} y cuece a fuego suave. [[20]]',
    'Incorpora {alubiaroja} escurridas y deja que espese. [[10]]',
    'Mientras, cuece el arroz y sirve juntos. [[16]]'], { basicos: 'comino, pimentón', tag: 'legumbre' }),
  // ——— Pescado
  R('salmon-horno', 'Salmón al horno con patata y espárragos', 'CN', 'F', 35, 'salmon:150:p patata:260:c esparrago:180 limon:40 aove:8', [
    'Calienta el horno a 200 °C. Corta {patata} en rodajas finas, alíñala y hornéala. [[18]]',
    'Añade los espárragos y {salmon} salpimentado con rodajas de limón. [[12]]',
    'Sirve cuando el salmón se separe en láminas.']),
  R('bol-salmon', 'Bol de salmón, quinoa y aguacate', 'CN', 'D', 25, 'salmon:140:p quinoa:65:c aguacate:60 pepino:100 zanahoria:60 soja:12 limon:20', [
    'Lava {quinoa} y cuécela. Déjala templar. [[14]]',
    'Marca {salmon} a la plancha, jugoso por dentro pero cocinado. [[7]]',
    'Corta pepino, zanahoria y aguacate.',
    'Monta el bol y aliña con {soja} y limón.']),
  R('merluza-verde', 'Merluza en salsa verde con guisantes', 'CN', 'E', 35, 'merluza:200:p patata:240:c guisante:100 cebolla:70 ajo:8 caldo:150 aove:12', [
    'Cuece {patata} en rodajas gruesas. [[14]]',
    'Pocha cebolla y ajo muy picados, sin que cojan color. [[8]]',
    'Machaca un trozo de patata, mézclalo con el caldo y mucho perejil, y añádelo para espesar. [[4]]',
    'Pon {merluza} y los guisantes en la salsa, tapa y mueve la cazuela de vez en cuando. [[7]]',
    'Junta las patatas y sirve.'], { basicos: 'perejil' }),
  R('merluza-cuscus', 'Merluza a la plancha con cuscús de verduras', 'CN', 'R', 15, 'merluza:200:p cuscus:75:c calabacin:150 pimrojo:80 limon:30 aove:12', [
    'Saltea calabacín y pimiento en dados pequeños con la mitad del aceite. [[7]]',
    'Mientras, hidrata {cuscus} con la misma cantidad de agua hirviendo, tapado. [[5]]',
    'Haz {merluza} a la plancha. [[5]]',
    'Suelta el cuscús con un tenedor, mezcla las verduras y termina con limón.']),
  R('lubina-panadera', 'Lubina al horno con patatas panadera', 'CN', 'E D', 50, 'lubina:190:p patata:280:c cebolla:100 pimverde:80 ajo:6 limon:30 aove:14', [
    'Corta {patata}, cebolla y pimiento en láminas finas. Mezcla con el aceite y sal.',
    'Hornéalo a 190 °C, removiendo a mitad. [[30]]',
    'Coloca {lubina} encima con el ajo laminado. [[12]]',
    'Riega con limón y reposa un par de minutos. [[2]]']),
  R('bacalao-tomate', 'Bacalao con tomate y pimientos', 'CN', 'E', 40, 'bacalao:190:p tomatetri:200 pimrojo:120 cebolla:90 pan:80:c ajo:6 aove:12', [
    'Descongela {bacalao} en la nevera desde la noche anterior y sécalo bien.',
    'Pocha cebolla, pimiento y ajo en tiras. [[12]]',
    'Añade {tomatetri} y pimentón, y deja que espese. [[14]]',
    'Pon el bacalao en la salsa y hazlo a fuego suave. [[7]]',
    'Acompaña con {pan}.'], { basicos: 'pimentón' }),
  R('sardinas-ensalada', 'Sardinas a la plancha con ensalada y pan', 'N', 'R', 15, 'sardinas:170:p pan:80:c tomate:160 lechuga:80 cebolla:30 limon:20 aove:8', [
    'Seca bien las sardinas y sálalas.',
    'Hazlas en la plancha muy caliente. [[5]]',
    'Aliña tomate, lechuga y cebolla con el aceite y limón.',
    'Sirve con {pan} tostado.']),
  R('gambas-espagueti', 'Espaguetis con gambas al ajillo', 'CN', 'R D', 20, 'gambas:170:p espagueti:80:c calabacin:180 ajo:10 limon:20 aove:14', [
    'Descongela {gambas} y sécalas bien.',
    'Cuece {espagueti} con el calabacín en tiras durante los dos últimos minutos. [[10]]',
    'Dora el ajo laminado en el aceite, sin quemarlo, y añade las gambas. [[3]]',
    'Mezcla todo con un cazo del agua de la pasta y termina con limón.']),
  R('gambas-arroz', 'Arroz con gambas y verduras', 'C', 'E D', 45, 'gambas:160:p arroz:80:c judia:100 pimrojo:80 tomatetri:80 caldo:250 ajo:6 aove:12', [
    'Saltea {gambas} un minuto y resérvalas. [[1]]',
    'Sofríe pimiento, judías y ajo. [[8]]',
    'Añade el tomate y pimentón, y deja que se concentre. [[5]]',
    'Echa {arroz}, da un par de vueltas y cubre con el caldo caliente. No remuevas más. [[17]]',
    'Reparte las gambas por encima y deja reposar tapado. [[4]]'], { basicos: 'pimentón' }),
  R('macarrones-atun', 'Macarrones con atún y tomate', 'CN', 'R F', 18, 'atun:110:p pasta:85:c tomatetri:180 cebolla:60 pimverde:60 parmesano:12 aove:8', [
    'Pon a cocer {pasta}. [[11]]',
    'Mientras, pocha cebolla y pimiento con el aceite. [[7]]',
    'Añade {tomatetri}, sal y orégano. [[6]]',
    'Mezcla con {atun} escurrido y la pasta, y ralla el queso.'], { basicos: 'orégano' }),
  R('ensalada-pasta', 'Ensalada de pasta con atún y mozzarella', 'C', 'F R', 20, 'pasta:75:c atun:80:p mozzarella:50 cherry:150 pepino:80 lechuga:50 aove:10', [
    'Cuece {pasta} y enfríala bajo el grifo. [[11]]',
    'Corta cherry, pepino y mozzarella.',
    'Mezcla con {atun}, la lechuga, el aceite y orégano.'], { basicos: 'orégano' }),
  R('tostas-sardinillas', 'Tostas de sardinillas, tomate y aguacate', 'N', 'R', 8, 'pan:100:c sardinillas:85:p tomate:160 aguacate:60 lechuga:60 limon:15', [
    'Tuesta {pan}.',
    'Machaca {aguacate} con limón y úntalo.',
    'Pon encima rodajas de tomate y {sardinillas}. Acompaña con las hojas verdes.']),
  // ——— Legumbre
  R('lentejas', 'Lentejas estofadas con verduras', 'C', 'E F', 60, 'lentejaseca:85:c patata:100 zanahoria:90 puerro:60 pimverde:60 tomatetri:60 ajo:5 jamon:25:p aove:10', [
    'Rehoga puerro, zanahoria, pimiento y ajo con el aceite. [[8]]',
    'Añade el jamón picado, el tomate y pimentón. [[3]]',
    'Echa {lentejaseca} lavadas, laurel y agua hasta cubrir tres dedos. Cuece a fuego suave. [[25]]',
    'Incorpora {patata} en trozos y sigue cociendo. [[18]]',
    'Prueba de sal y deja reposar. [[5]]'], { basicos: 'pimentón, laurel' }),
  R('ensalada-lentejas', 'Ensalada templada de lentejas y feta', 'CN', 'R', 12, 'lenteja:230:c feta:50:p pimrojo:80 pepino:80 cherry:120 cebolla:30 limon:20 aove:10', [
    'Enjuaga {lenteja} y caliéntalas un momento. [[2]]',
    'Pica pimiento, pepino, cherry y cebolla.',
    'Mezcla con el queso, el aceite y limón. Sirve templada.']),
  R('garbanzos-espinacas', 'Garbanzos con espinacas y huevo', 'CN', 'F R', 20, 'garbanzo:220:c espinaca:200 huevo:112:p tomatetri:80 ajo:8 cebolla:60 aove:10', [
    'Sofríe cebolla y ajo con el aceite. [[6]]',
    'Añade el tomate, comino y pimentón. [[4]]',
    'Echa las espinacas a puñados y después {garbanzo}. [[6]]',
    'Haz {huevo} a la plancha y ponlo encima.'], { basicos: 'comino, pimentón' }),
  R('garbanzos-atun', 'Ensalada de garbanzos y atún', 'CN', 'R', 10, 'garbanzo:200:c atun:90:p tomate:160 pimverde:60 cebolla:30 pepino:80 aove:12 limon:15', [
    'Enjuaga y escurre {garbanzo}.',
    'Pica todas las verduras.',
    'Mezcla con {atun}, el aceite, limón y sal. Gana si reposa un rato.']),
  R('alubias-calabaza', 'Alubias con calabaza y pavo', 'CN', 'F', 30, 'alubia:210:c calabaza:200 pavo:110:p puerro:70 zanahoria:50 ajo:5 aove:10', [
    'Rehoga puerro, zanahoria y ajo. [[6]]',
    'Añade {pavo} en dados y dóralo. [[5]]',
    'Incorpora la calabaza en dados pequeños y un vaso de agua. [[12]]',
    'Echa {alubia} y calienta sin remover mucho. [[4]]']),
  // ——— Huevo y vegetal
  R('tortilla-patata', 'Tortilla de patata con ensalada', 'N', 'E D', 40, 'huevo:140:p patata:260:c cebolla:80 lechuga:80 tomate:160 aove:18', [
    'Corta {patata} y la cebolla finas y hazlas a fuego medio con el aceite, tapadas. [[20]]',
    'Bate {huevo}, mezcla con la patata escurrida y deja reposar. [[5]]',
    'Cuaja la tortilla por los dos lados. [[6]]',
    'Acompaña con la ensalada.']),
  R('tortilla-champinon', 'Revuelto de champiñones y gambas', 'N', 'R', 14, 'huevo:112:p gambas:80 champinon:200 ajo:6 pan:80:c aove:10', [
    'Saltea los champiñones con el ajo hasta que se doren. [[7]]',
    'Añade las gambas ya descongeladas. [[2]]',
    'Echa {huevo} batidos y retira del fuego cuando estén cremosos. [[1]]',
    'Sirve sobre {pan} tostado.']),
  R('huevos-tomate', 'Huevos al horno en salsa de tomate', 'N', 'F', 25, 'huevo:112:p tomatetri:250 pimrojo:120 cebolla:80 feta:30 pan:90:c ajo:5 aove:10', [
    'Pocha cebolla, pimiento y ajo. [[8]]',
    'Añade {tomatetri}, comino y pimentón, y reduce. [[8]]',
    'Haz huecos en la salsa, casca {huevo} y tapa hasta que cuajen. [[6]]',
    'Desmiga el queso y moja con {pan}.'], { basicos: 'comino, pimentón' }),
  R('pizza-tortilla', 'Pizza rápida en tortilla', 'N', 'R D', 15, 'tortillas:80:c mozzarella:70:p pavococido:80:p tomatetri:80 champinon:80 lechuga:60 aove:5', [
    'Calienta el horno a 220 °C.',
    'Reparte sobre {tortillas} el tomate con orégano, los champiñones laminados, el pavo y la mozzarella.',
    'Hornea hasta que el borde esté crujiente. [[8]]',
    'Sirve con hojas verdes por encima.'], { basicos: 'orégano' }),
  R('cuscus-feta', 'Cuscús con verduras asadas y queso feta', 'CN', 'F', 30, 'cuscus:75:c calabacin:150 berenjena:150 pimrojo:80 garbanzo:80 feta:50:p aove:12 limon:20', [
    'Corta las verduras en dados, alíñalas y ásalas a 210 °C. [[22]]',
    'Hidrata {cuscus} con agua hirviendo, tapado. [[5]]',
    'Mezcla todo con los garbanzos, el queso y limón.'], { tag: 'legumbre' }),
  R('tofu-wok', 'Tofu crujiente con verduras y arroz', 'CN', 'F', 25, 'tofu:180:p arroz:70:c brocoli:150 pimrojo:80 zanahoria:50 soja:15 ajo:5 aove:10', [
    'Seca bien {tofu}, córtalo en dados y pon a cocer {arroz}. [[16]]',
    'Mientras, dora el tofu por todas las caras. [[9]]',
    'Saltea las verduras a fuego fuerte. [[5]]',
    'Junta con {soja} y sirve sobre el arroz.']),
  R('crema-calabacin', 'Crema de calabacín con huevo y jamón', 'N', 'F', 25, 'calabacin:350 puerro:80 patata:130:c huevo:112:p jamon:20 pan:40 aove:10', [
    'Rehoga el puerro, añade calabacín y {patata}, cubre de agua y cuece. [[16]]',
    'Mientras, cuece {huevo}. [[10]]',
    'Tritura la crema y sirve con el huevo picado, el jamón y el pan.']),
  // ——— Con platos ya preparados
  R('prep-lentejas', 'Lentejas ya guisadas con ensalada', 'CN', 'R F', 5, 'prepLentejas:420:c fresco:60:p lechuga:80 tomate:160 aove:6', [
    'Calienta {prepLentejas}. [[3]]',
    'Prepara la ensalada con el queso y alíñala.'], { prep: 1, tag: 'legumbre' }),
  R('prep-tortilla', 'Tortilla de patata hecha con ensalada de atún', 'N', 'R F', 6, 'prepTortilla:220:c atun:60:p lechuga:100 tomate:160 aove:5', [
    'Calienta {prepTortilla} en la sartén o al microondas. [[3]]',
    'Mezcla la ensalada con {atun} y alíñala.'], { prep: 1 }),
  R('prep-pollo', 'Pollo asado con patatas y ensalada', 'CN', 'R F D', 12, 'prepPollo:200:p patata:260:c lechuga:100 tomate:160 aove:5', [
    'Haz {patata} al microondas, tapada y en trozos. [[9]]',
    'Calienta {prepPollo} y sirve con la ensalada.'], { prep: 1 }),
  R('prep-gazpacho', 'Gazpacho con tosta de atún y huevo', 'N', 'R', 12, 'prepGazpacho:300 pan:90:c atun:60:p huevo:56 tomate:80', [
    'Cuece {huevo}. [[10]]',
    'Tuesta {pan} y monta la tosta con tomate, {atun} y huevo.',
    'Sirve {prepGazpacho} bien frío.'], { prep: 1 }),
  R('prep-crema', 'Crema de verduras con tortilla francesa', 'N', 'R F', 10, 'prepCrema:350 huevo:112:p pan:80:c fresco:40 aove:6', [
    'Calienta {prepCrema}. [[4]]',
    'Haz la tortilla con {huevo}. [[3]]',
    'Sirve con {pan} y el queso.'], { prep: 1 }),
  // ——— Desayunos
  R('d-avena', 'Avena con leche, plátano y nueces', 'D', 'F', 8, 'avena:60:c leche:250 platano:110 nuez:15', [
    'Cuece {avena} con la leche a fuego suave, sin parar de remover. [[5]]',
    'Sirve con el plátano en rodajas y las nueces.']),
  R('d-tostada-jamon', 'Tostadas con tomate, aceite y jamón', 'D', 'R', 6, 'pan:90:c tomate:80 jamon:35:p aove:8 mandarina:200', [
    'Tuesta {pan}.', 'Ralla el tomate, repártelo con el aceite y cubre con {jamon}.', 'Acompaña con la fruta.']),
  R('d-tostada-huevo', 'Tostadas de aguacate y huevo', 'D', 'F', 10, 'pan:80:c aguacate:75 huevo:112:p naranja:220', [
    'Tuesta {pan} y extiende {aguacate} machacado con sal.', 'Haz {huevo} a la plancha o cocidos. [[4]]', 'Acompaña con la naranja.']),
  R('d-griego', 'Yogur griego con avena, arándanos y nueces', 'D', 'R', 3, 'griego:200:p avena:45:c arandano:80 nuez:15', [
    'Sirve {griego} con {avena}, los arándanos y las nueces.']),
  R('d-batido', 'Queso batido con avena y fresas', 'D', 'R', 4, 'batido:250:p avena:50:c fresa:120 almendra:15', [
    'Mezcla {batido} con {avena}.', 'Añade las fresas y las almendras.']),
  R('d-pavo', 'Tostadas de queso fresco y pavo', 'D', 'R', 6, 'pan:90:c fresco:60 pavococido:50:p aove:5 kiwi:200', [
    'Tuesta {pan}.', 'Reparte el queso, {pavococido} y el aceite. Acompaña con los kiwis.']),
  // ——— Meriendas
  R('m-yogur', 'Yogur con manzana y nueces', 'M', 'R', 3, 'yogur:250:p manzana:180:c nuez:15', ['Trocea la manzana y mézclala con {yogur} y las nueces.']),
  R('m-batido', 'Queso batido con plátano y cacahuete', 'M', 'R', 3, 'batido:250:p platano:110:c cacahuete:15', ['Mezcla {batido} con el plátano y la crema de cacahuete.']),
  R('m-bocadillo', 'Bocadillo integral de pavo y tomate', 'M', 'R', 5, 'pan:80:c pavococido:60:p tomate:60 aove:5', ['Monta el bocadillo con {pan}, {pavococido}, el tomate y el aceite.']),
  R('m-hummus', 'Hummus con zanahoria y pan', 'M', 'R', 5, 'hummus:60:p zanahoria:120 pan:50:c', ['Corta la zanahoria en bastones y sírvela con {hummus} y {pan}.']),
  R('m-fruta', 'Pera con almendras y chocolate negro', 'M', 'R', 2, 'pera:170:c almendra:25:p chocolate:15', ['Sirve la pera con {almendra} y el chocolate.']),
  R('m-licuado', 'Batido de leche, plátano y avena', 'M', 'R', 4, 'leche:300:p platano:110 avena:30:c', ['Tritura todo hasta que quede fino.']),
  ...ampliacion(R),
  ...masCasa(R),
  ...masMundo(R),
  ...masDulce(R),
  ...masAire(R),
  ...caprichos(R)
];
// Sabores que se preguntan en los gustos y que en las recetas van en «basicos»
const SABORES = { picante: /guindilla|picante|cayena/, curry: /curry/, comino: /comino/, curcuma: /cúrcuma/, canela: /canela/, pimenton: /pimentón/, jengibre: /jengibre/, cilantro: /cilantro/, perejil: /perejil/, albahaca: /albahaca/, hierbabuena: /hierbabuena/, eneldo: /eneldo/, oregano: /orégano|tomillo|romero/, mostaza: /mostaza/, vinagre: /vinagre/, vino: /vino (blanco|tinto)/, azafran: /azafrán/, encurtido: /pepinillo|alcaparra/, cafe: /café/ };
for (const r of RECETAS) r.sab = Object.keys(SABORES).filter(k => SABORES[k].test(r.basicos || ''));
export const POR_ID = Object.fromEntries(RECETAS.map(r => [r.id, r]));
