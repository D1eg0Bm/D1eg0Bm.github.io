// En qué época apetece más cada plato. Solo inclina la balanza: nada se prohíbe por no ser su época.
// (La fruta que solo se vende unos meses va aparte, con «temp» en datos/alimentos.js.)

// Cuánto calor hace cada mes en España, de -1 (pleno invierno) a 1 (pleno verano)
const CALOR = [-1, -.9, -.5, 0, .4, .8, 1, 1, .5, 0, -.6, -1];
// Meses en que cada fruta o verdura está mejor y más barata: [primero, último]. Lo que hay igual todo el año no se pone
const MESES = {
  calabaza: [9, 2], alcachofa: [11, 5], esparrago: [3, 6], haba: [3, 5], judia: [6, 10], berenjena: [6, 10], calabacin: [5, 10], tomate: [6, 10], cherry: [5, 10], pepino: [5, 9], pimrojo: [6, 11], pimverde: [6, 10], padron: [6, 10],
  coliflor: [10, 4], brocoli: [10, 4], colbruselas: [10, 2], lombarda: [10, 3], repollo: [10, 4], cardo: [11, 2], escarola: [10, 3], endivia: [10, 4], acelga: [10, 5], espinaca: [10, 5], puerro: [9, 4], boniato: [10, 3], castana: [10, 1], setas: [9, 12], granada: [9, 12],
  naranja: [11, 5], mandarina: [10, 2], pomelo: [11, 4], caqui: [9, 12], kiwi: [11, 5], uva: [8, 12], pera: [7, 2], fresa: [2, 6], cereza: [5, 7], melon: [6, 9], arandano: [5, 9], frambuesa: [5, 10], mora: [7, 10],
  sandia: [5, 9], melocoton: [5, 9], ciruela: [6, 9], albaricoque: [5, 7], higo: [6, 9]
};
// Platos fríos y platos de cuchara o de horno, por su nombre
const FRESCO = /^gazpacho\b|^vaso de gazpacho|^salmorejo|^ajoblanco|^ensalada (?!templada)|^ensaladilla|ceviche|^poke|tabulé|fattoush|carpaccio|^remojón|pipirrana|mojete|esqueixada|^xató|empedrat|^papas aliñás|^causa|^melón|^sandía|boquerones en vinagre|^aguacates rellenos|^cogollos|^pavo frío|en escabeche|^huevos rellenos|yogur frío|^larb|sushi|helad|congelad|^batido|^lassi|^café batido|^gelatina|^cuenco de|^bol de batido|^macedonia|^avena nocturna|^pudin de chía|^tzatziki|tiramisú/i;
const FRESQUITO = /^bol de (salmón|arroz con salmón)|^escalivada|^asadillo|^endibias con|^tostas? de (sardin|aguacate)|^wrap |^wraps |^guacamole|^zorongollo|^souvlaki|^pita |^yogur|^queso batido|^cottage|^muesli|^copos|^bircher|^cerezas|^ciruelas|^moras|^requesón/i;
const CUCHARA = /(?<!jamón )cocido|fabada|potaje|puchero|\bguis(?:o|ad[oa]s?)\b|estofad|^lentejas|^sopa|sopa de|caldo|callos|marmitako|gulash|borsch|ribollita|minestrone|ramen|\bpho\b|escudella|^olla|^pote|^pochas|caldereta|caldeirada|carrillera|fricandó|^bigos|^chili|feijoada|harira|^gazpachos|gazpachuelo|atascaburras|trinxat|rancho canario|porrusalda|^migas|patatas a la riojana|suquet|caldoso|vino tinto|^emblanco|^papas con choco|butifarra|^alubias (con (calabaza|chorizo|codorniz|almejas)|a la)|chucrut|castañas|churros|a la taza|^gachas|avena caliente|^polenta/i;
const CALENTITO = /^crema (?!de cacao)|^puré|gratinad|risotto|lasaña|canelones|moussaka|stroganoff|tajín|^dal\b|(?<!crujientes al )curry|masala|^garbanzos (con|guisados|cremosos)|meloso|al horno con garbanzos|en salsa|pastel de (?!patata)|asad[oa] con|^avena al horno|^avena horneada|^manzana|^albóndigas|^arroz con leche|a la cazuela|^huevos al horno|chilindrón|pepitoria/i;
const temple = new Map();
// De -1 (de invierno) a 1 (de verano)
export function temperatura(r) {
  let t = temple.get(r.id);
  if (t === undefined) temple.set(r.id, t = CUCHARA.test(r.nombre) ? -1 : FRESCO.test(r.nombre) ? 1 : CALENTITO.test(r.nombre) ? -.5 : FRESQUITO.test(r.nombre) ? .5 : 0);
  return t;
}
const mesDe = lunes => { const [a, m, d] = lunes.split('-').map(Number); return new Date(a, m - 1, d + 3, 12).getMonth() + 1; }; // el mes en que cae casi toda la semana
// 1 en sus meses, -0,3 justo antes o después, -1 fuera de época y 0 si da igual
export function deMes(k, lunes) {
  const t = MESES[k]; if (!t) return 0;
  const m = mesDe(lunes), en = x => t[0] <= t[1] ? x >= t[0] && x <= t[1] : x >= t[0] || x <= t[1];
  return en(m) ? 1 : en(m % 12 + 1) || en((m + 10) % 12 + 1) ? -.3 : -1;
}
// Cuánto apetece un plato esa semana, más o menos de -1,5 a 1,5
export function apetece(r, lunes) {
  let s = 0, n = 0;
  for (const i of r.ing) if (MESES[i.k] && i.g >= 40) { s += deMes(i.k, lunes); n++; }
  return temperatura(r) * CALOR[mesDe(lunes) - 1] + (n ? .5 * s / n : 0);
}
