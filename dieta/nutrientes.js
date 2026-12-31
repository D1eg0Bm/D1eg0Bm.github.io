// Vitaminas, minerales y otros nutrientes: cuánto hace falta de cada uno.
// El objetivo es la ingesta de referencia de la EFSA (la autoridad europea) para cada edad y sexo; el mínimo, la necesidad media (con menos, la mitad de la gente se queda corta);
// y el máximo, el límite que se considera seguro todos los días. Lo que la EFSA no fija se queda en blanco.
const h = p => p.sexo === 'h', joven = p => p.edad < 18;
const x2 = (p, a, b) => h(p) ? a : b;
// [clave, nombre, unidad, grupo, (perfil, kcal del día) => [mínimo, objetivo, máximo], nota]
export const NUTRIENTES = [
  ['fibra', 'Fibra', 'g', 'gen', () => [0, 25, 0], 'Ayuda a la digestión y a llenarse con menos. Está en legumbres, verdura, fruta y pan integral.'],
  ['azucar', 'Azúcares', 'g', 'gen', () => [0, 0, 0], 'Suma los de la fruta, la verdura y la leche, que no son un problema. Por eso no lleva tope.'],
  ['satu', 'Grasa saturada', 'g', 'gen', (p, k) => [0, 0, k * .1 / 9], 'Mejor por debajo de un 10 % de la energía, que es lo que recomienda la OMS.'],
  ['chol', 'Colesterol', 'mg', 'gen', () => [0, 0, 0], 'Al colesterol de la sangre le afecta más la grasa saturada que el que se come. Es solo informativo.'],
  ['na', 'Sodio', 'mg', 'gen', () => [0, 0, 2000], 'Es el que llevan los alimentos. La sal que añades al cocinar no está contada: cada gramo de sal son unos 400 mg.'],
  ['k', 'Potasio', 'mg', 'min', () => [0, 3500, 0], 'Para los músculos y la tensión. Está en patata, legumbres, plátano y verdura.'],
  ['ca', 'Calcio', 'mg', 'min', p => joven(p) ? [960, 1150, 2500] : p.edad < 25 ? [860, 1000, 2500] : [750, 950, 2500], 'Para los huesos. Está en lácteos, sardinas en lata, tofu y verdura de hoja.'],
  ['fe', 'Hierro', 'mg', 'min', p => h(p) ? [6, 11, 40] : p.edad > 50 ? [6, 11, 40] : joven(p) ? [7, 13, 40] : [7, 16, 40], 'El de la carne y el pescado se aprovecha mejor. El de las legumbres mejora con algo de vitamina C.'],
  ['mg', 'Magnesio', 'mg', 'min', p => joven(p) ? [0, x2(p, 300, 250), 0] : [0, x2(p, 350, 300), 0], 'Para los músculos y los nervios. Está en frutos secos, legumbres y cereales integrales.'],
  ['p', 'Fósforo', 'mg', 'min', p => [0, joven(p) ? 640 : 550, 0], 'Casi nadie se queda corto: está en todo lo que lleva proteína.'],
  ['zn', 'Zinc', 'mg', 'min', p => [x2(p, 9.3, 7.6), x2(p, 11.7, 9.3), 25], 'Para las defensas y para reparar tejidos. Está en carne, marisco, legumbres y semillas.'],
  ['se', 'Selenio', 'µg', 'min', () => [0, 70, 255], 'Depende mucho del suelo donde crece la comida, así que es una cifra orientativa.'],
  ['cu', 'Cobre', 'mg', 'min', p => [0, x2(p, 1.6, 1.3), 5], 'Está en hígado, marisco, frutos secos y legumbres.'],
  ['mn', 'Manganeso', 'mg', 'min', () => [0, 3, 0], 'Está en cereales integrales, frutos secos y legumbres.'],
  ['a', 'Vitamina A', 'µg', 'vit', p => [x2(p, 570, 490), x2(p, 750, 650), 0], 'Para la vista y la piel. Está en zanahoria, boniato, espinacas, huevo e hígado.'],
  ['c', 'Vitamina C', 'mg', 'vit', p => [x2(p, 90, 80), x2(p, 110, 95), 0], 'Está en fruta y verdura. Al cocinar se pierde una parte.'],
  ['d', 'Vitamina D', 'µg', 'vit', () => [0, 15, 100], 'Casi toda la hace la piel con el sol, así que es normal quedarse corto con la comida. Está en pescado azul y huevo.'],
  ['e', 'Vitamina E', 'mg', 'vit', p => [0, x2(p, 13, 11), 300], 'Está en aceite de oliva, frutos secos y semillas.'],
  ['vk', 'Vitamina K', 'µg', 'vit', () => [0, 70, 0], 'Está en la verdura de hoja verde. Si tomas anticoagulantes, consúltalo antes de cambiar lo que comes.'],
  ['b1', 'Tiamina (B1)', 'mg', 'vit', (p, k) => [k * .0003, k * .00042, 0], 'Sirve para sacar energía de los hidratos. Está en cerdo, legumbres y cereales integrales.'],
  ['b2', 'Riboflavina (B2)', 'mg', 'vit', () => [1.3, 1.6, 0], 'Está en lácteos, huevos, carne y almendras.'],
  ['b3', 'Niacina (B3)', 'mg', 'vit', (p, k) => [k * .0054, k * .0067, 0], 'Incluye la que el cuerpo fabrica con la proteína.'],
  ['b5', 'Ácido pantoténico (B5)', 'mg', 'vit', () => [0, 5, 0], 'Está repartido por casi todos los alimentos.'],
  ['b6', 'Vitamina B6', 'mg', 'vit', p => [x2(p, 1.5, 1.3), x2(p, 1.7, 1.6), 12], 'Está en carne, pescado, patata, plátano y garbanzos.'],
  ['b9', 'Folato (B9)', 'µg', 'vit', () => [250, 330, 0], 'Está en legumbres y verdura de hoja. En el embarazo, o si se busca, hace falta bastante más: consúltalo.'],
  ['b12', 'Vitamina B12', 'µg', 'vit', () => [0, 4, 0], 'Solo está en alimentos de origen animal. Quien no los toma necesita un suplemento.'],
  ['colina', 'Colina', 'mg', 'vit', () => [0, 400, 0], 'Está sobre todo en el huevo, la carne y el pescado.']
].map(([k, n, u, g, f, t]) => ({ k, n, u, g, f, t }));
export const NUTRIENTE = Object.fromEntries(NUTRIENTES.map(x => [x.k, x]));
export const GRUPOS_N = [['gen', 'Generales'], ['min', 'Minerales'], ['vit', 'Vitaminas']];
// Las referencias de una persona, con lo que haya cambiado a mano
export function referencia(k, p, kcal, mio) { const [min, obj, max] = mio || NUTRIENTE[k].f(p, kcal); return { min: min || 0, obj: obj || 0, max: max || 0 }; }
// En qué punto está: bajo (no llega al mínimo), corto, bien, alto o nada (si no hay referencia)
export function punto(v, { min, obj, max }) { return max && v > max * 1.005 ? 'alto' : min && v < min ? 'bajo' : obj && v < obj * .95 ? 'corto' : min || obj || max ? 'bien' : 'nada'; }
