// Acompañantes que se pueden cambiar sin que el plato deje de ser el mismo: por qué se cambian y cómo se cuentan el nombre y los pasos.
// Qué no se toca: la proteína, la legumbre, lo que da nombre al plato (antes del primer «con») y lo que está en FIJO.
import { ALIMENTOS } from './datos/alimentos.js';
import { CAPAS, DENTRO, SIN_NOTAR, NO_SE_NOTA } from './datos/acompana.js';

// Cambios posibles, del más al menos parecido. Lo cocinado y lo crudo no se cambian por lo mismo
const lee = t => Object.fromEntries(t.trim().split('\n').map(l => { const [k, v] = l.split(':'); return [k.trim(), v.trim().split(' ')]; }));
const COCINADO = lee(`
brocoli: judia esparrago coliflor calabacin zanahoria guisante champinon
coliflor: brocoli calabacin judia zanahoria
judia: esparrago brocoli guisante calabacin zanahoria
esparrago: judia brocoli calabacin champinon
calabacin: berenjena champinon brocoli pimrojo zanahoria judia
berenjena: calabacin champinon pimrojo
champinon: setas calabacin berenjena esparrago brocoli
setas: champinon calabacin esparrago
pimrojo: pimverde calabacin zanahoria champinon berenjena
pimverde: pimrojo calabacin judia champinon zanahoria
piquillo: asado pimrojo
asado: piquillo pimrojo
zanahoria: calabaza pimrojo calabacin judia puerro
calabaza: zanahoria boniato calabacin
guisante: judia haba zanahoria maiz brocoli
haba: guisante judia
alcachofa: esparrago judia champinon brocoli
espinaca: acelga guisante calabacin esparrago brocoli
acelga: espinaca repollo judia brocoli
repollo: acelga judia brocoli zanahoria espinaca
lombarda: repollo zanahoria
colbruselas: brocoli repollo judia
cebolla: puerro cebolleta chalota calabacin zanahoria
puerro: cebolla cebolleta calabacin
cebolleta: cebolla chalota puerro
chalota: cebolla cebolleta puerro
apio: puerro zanahoria calabacin
maiz: guisante zanahoria pimrojo
tomate: tomatetri cherry pimrojo calabacin zanahoria
cherry: tomate pimrojo calabacin champinon
ajete: cebolleta esparrago
ajo: cebolleta puerro
padron: pimverde esparrago
patata: boniato
boniato: patata calabaza
yuca: patata boniato
manzana: pera
pera: manzana
`);
const CRUDO = lee(`
lechuga: rucula escarola espinaca pepino tomate
rucula: lechuga espinaca escarola
escarola: lechuga rucula espinaca
espinaca: lechuga rucula escarola
endivia: lechuga escarola
tomate: cherry pepino pimrojo zanahoria lechuga
cherry: tomate pepino pimrojo zanahoria
pepino: tomate cherry zanahoria pimverde lechuga
zanahoria: pepino tomate pimrojo remolacha
pimrojo: pimverde pepino cherry zanahoria
pimverde: pimrojo pepino cherry zanahoria
cebolla: cebolleta chalota pepino rabanito
cebolleta: cebolla chalota pepino rabanito
chalota: cebolla cebolleta
remolacha: zanahoria tomate
maiz: zanahoria cherry pepino
lombarda: repollo zanahoria lechuga
repollo: lombarda lechuga zanahoria
apio: pepino zanahoria
rabanito: pepino zanahoria
aguacate: tomate cherry pepino
esparragoblanco: palmito tomate
palmito: esparragoblanco tomate
asado: piquillo tomate
piquillo: asado tomate
champinon: pepino cherry
ajo: cebolleta
platano: mango pera fresa manzana uva pina frambuesa arandano
manzana: pera uva platano mandarina kiwi naranja pina arandano fresa
pera: manzana uva platano mandarina kiwi naranja arandano mango
mandarina: naranja kiwi pina uva manzana pera platano mango fresa
naranja: mandarina kiwi pina mango fresa manzana pera uva platano
kiwi: pina fresa mandarina naranja mango uva pera manzana platano
fresa: frambuesa arandano kiwi mandarina platano manzana mango uva
arandano: frambuesa fresa mora platano manzana
frambuesa: fresa arandano mora platano
mora: arandano frambuesa fresa
frutosrojos: fresa arandano frambuesa platano
mango: pina platano pera
pina: mango mandarina manzana
uva: manzana pera arandano mandarina fresa kiwi
melon: pera manzana mango
granada: arandano uva
papaya: mango pina
`);
const SIEMPRE = lee(`
limon: lima
lima: limon
nuez: almendra avellana pistacho anacardo pipacalabaza
almendra: nuez avellana anacardo pistacho pipacalabaza
avellana: almendra nuez anacardo
pistacho: almendra nuez anacardo
anacardo: almendra cacahueteent nuez
cacahueteent: anacardo almendra pipagirasol
pinon: almendra nuez pipagirasol
pipacalabaza: pipagirasol almendra
pipagirasol: pipacalabaza almendra
sesamo: pipagirasol lino
pasa: orejon datil ciruelapasa
datil: pasa orejon
orejon: pasa datil
aceituna: aceitunaverde pimrojo cherry
aceitunaverde: aceituna pimrojo cherry
feta: fresco cabra mozzarella
fresco: feta mozzarella requeson
cabra: feta fresco brie
mozzarella: emmental provolone fresco
parmesano: semicurado emmental
semicurado: emmental parmesano
emmental: mozzarella semicurado
provolone: mozzarella emmental
fundir: emmental mozzarella
brie: cabra mozzarella
azul: cabra brie
burrata: mozzarella
untar: fresco requeson
mascarpone: untar
griego: yogur yogursoja
yogur: griego yogursoja yogurcabra
leche: bebidaavena bebidasoja bebidaalmendra
bebidaavena: leche bebidaalmendra bebidasoja
bebidaalmendra: bebidaavena leche bebidasoja
bebidasoja: leche bebidaavena
jamon: pavococido york cecina
bacon: pavococido york jamon
york: pavococido jamon
pavococido: york jamon
mayonesa: yogur
ketchup: tomatefrito
guacamole: aguacate
tomateseco: cherry
pan: barra molde centeno
barra: pan molde pita
centeno: pan barra
mollete: pan barra
tostado: pan barra
`);
// El hidrato de acompañar solo se cambia por otro distinto si va aparte: tiene su propio paso y se sirve al lado
const APARTE = lee(`
arroz: quinoa cuscus patata
quinoa: arroz cuscus patata
cuscus: quinoa arroz patata
patata: boniato arroz quinoa
boniato: patata arroz quinoa
mazorca: patata boniato
pasta: arroz patata
yuca: patata boniato arroz
`);
const SABOR = lee(`
cilantro: perejil hierbabuena albahaca
perejil: albahaca oregano eneldo
albahaca: oregano perejil
hierbabuena: perejil albahaca cilantro
eneldo: perejil albahaca
oregano: albahaca perejil
picante: pimenton oregano comino
comino: pimenton oregano
curcuma: pimenton comino
pimenton: oregano comino
`);
// Platos en los que algo que no se ve en el nombre es la gracia del plato
const FIJO = lee(`
k-marmitako: patata
k-hazan: cebolla
k-mejadra: cebolla
t-pollo-chilindron: pimrojo
t-bacalao-riojana: piquillo
t-caldo-gallego: patata
t-cocido-montanes: repollo
t-ensaladilla: patata mayonesa
t-escalivada: berenjena pimrojo
t-zarangollo: calabacin
t-salmorejo: tomate pan
t-migas: pan
w-norma: berenjena
w-moussaka: berenjena
w-bulgogi: lechuga
w-larb: lechuga
w-ceviche: limon lima
w-ratatouille: calabacin berenjena
w-lomo-saltado: patata cebolla tomate
w-jambalaya: arroz
t-porrusalda: puerro patata
t-emblanco: patata
t-mojo: asado
t-suquet: patata
t-atascaburras: patata
t-caldero: asado
t-bacalao-vizcaina: asado cebolla
t-zorongollo: asado
t-asadillo: asado
t-pipirrana: tomate
t-esqueixada: tomate
t-tumbet: berenjena calabacin patata pimrojo
t-huevos-rotos: patata
t-lentejas-chorizo: chorizo
h-macarrones-chorizo: chorizo
h-ensalada-mixta: lechuga
h-campera: patata
h-pure-pollo: patata
h-calabacin-relleno: calabacin
l-fish-chips: patata
k2-gazpacho-cerezas: tomate
w2-bras: patata cebolla
w2-caldo-verde: repollo patata
w2-caponata: berenjena
w2-yassa: cebolla limon
w2-menemen: tomate
w2-huevo-tomate: tomate
w2-biryani: arroz
w2-causa: patata
w2-cobb: lechuga
w2-fattoush: pita lechuga
w2-aji-gallina: molde
w2-tzatziki: pepino
`);

// Cómo se nombra cada alimento en los textos: género y número, nombre, y otras formas en que sale escrito
const F = {};
for (const l of `
brocoli|m|brócoli
coliflor|f|coliflor
judia|fp|judías verdes|judías verdes|judías(?! blancas| pintas)
esparrago|mp|espárragos|espárragos verdes|espárragos(?! blancos)|trigueros
calabacin|m|calabacín|calabacines|calabacín
berenjena|f|berenjena|berenjenas?
champinon|mp|champiñones|champiñón|champiñones
setas|fp|setas
pimrojo|m|pimiento rojo|pimientos?(?! (?:de padrón|asados?|del piquillo|verdes?))(?: rojos?)?
pimverde|m|pimiento verde|pimientos?(?! (?:de padrón|asados?|del piquillo|rojos?))(?: verdes?)?
piquillo|mp|piquillos|pimientos del piquillo|piquillos?
asado|mp|pimientos asados|pimientos? asados?|pimientos?
zanahoria|f|zanahoria|zanahorias?
calabaza|f|calabaza
guisante|mp|guisantes
haba|fp|habas|habas|habitas
alcachofa|fp|alcachofas|alcachofas?
espinaca|fp|espinacas
acelga|fp|acelgas
repollo|m|repollo|repollo|col(?! de| lombarda)
lombarda|f|lombarda|col lombarda|lombarda
colbruselas|fp|coles de Bruselas|coles de Bruselas|coles
cebolla|f|cebolla|cebollas?(?! tierna)
puerro|m|puerro|puerros?
cebolleta|f|cebolleta|cebolletas?
chalota|f|chalota|chalotas?
apio|m|apio
maiz|m|maíz
tomate|m|tomate|tomates?(?! (?:triturado|frito|seco|cherry|natural))
cherry|mp|cherrys|tomates cherry|tomatitos|cherrys?
tomatetri|m|tomate triturado|tomate triturado
ajete|mp|ajos tiernos|ajos tiernos|ajetes?
ajo|m|ajo|ajos?(?! (?:en polvo|tiernos?))
padron|mp|pimientos de Padrón|pimientos de Padrón|pimientos
patata|f|patata|patatas?|papas
boniato|m|boniato|boniatos?
yuca|f|yuca
lechuga|f|lechuga|lechuga|cogollos?
rucula|f|rúcula
escarola|f|escarola
endivia|fp|endibias|endibias?
pepino|m|pepino|pepinos?
remolacha|f|remolacha
rabanito|mp|rabanitos
aguacate|m|aguacate|aguacates?
esparragoblanco|mp|espárragos blancos|espárragos(?: blancos)?
palmito|mp|palmitos
arroz|m|arroz
quinoa|f|quinoa
cuscus|m|cuscús
mazorca|f|mazorca|mazorcas?
pasta|f|pasta|pasta|macarrones
platano|m|plátano|plátanos?
manzana|f|manzana|manzanas?
pera|f|pera|peras?
mandarina|f|mandarina|mandarinas?
naranja|f|naranja|naranjas?
kiwi|m|kiwi|kiwis?
fresa|fp|fresas|fresas?
arandano|mp|arándanos
frambuesa|fp|frambuesas
mora|fp|moras
frutosrojos|mp|frutos rojos
mango|m|mango
pina|f|piña
uva|fp|uvas|uvas?
melon|m|melón
granada|f|granada
papaya|f|papaya
limon|m|limón|limón
lima|f|lima
nuez|fp|nueces|nueces|nuez(?! moscada)
almendra|fp|almendras|almendras?
avellana|fp|avellanas
pistacho|mp|pistachos|pistachos?
anacardo|mp|anacardos
cacahueteent|mp|cacahuetes|cacahuetes?
pinon|mp|piñones
pipacalabaza|fp|pipas de calabaza|pipas de calabaza|pipas
pipagirasol|fp|pipas de girasol|pipas de girasol|pipas
sesamo|m|sésamo
lino|m|lino
pasa|fp|pasas
datil|mp|dátiles
orejon|mp|orejones
ciruelapasa|fp|ciruelas pasas|ciruelas
aceituna|fp|aceitunas
aceitunaverde|fp|aceitunas verdes|aceitunas(?: verdes)?
feta|f|feta|queso feta|feta
fresco|m|queso fresco|queso fresco
cabra|m|queso de cabra|queso de cabra
mozzarella|f|mozzarella
parmesano|m|parmesano
semicurado|m|queso semicurado|queso semicurado|semicurado
emmental|m|emmental
provolone|m|provolone
fundir|m|queso para fundir|cheddar
brie|m|brie
azul|m|queso azul|queso azul
burrata|f|burrata
untar|m|queso de untar|queso crema|queso de untar
requeson|m|requesón
mascarpone|m|mascarpone
griego|m|yogur griego|yogur griego
yogur|m|yogur|yogur(?! griego)
yogursoja|m|yogur de soja
yogurcabra|m|yogur de cabra
leche|f|leche|leche(?! de coco)
bebidaavena|f|bebida de avena|bebida de avena
bebidaalmendra|f|bebida de almendra|bebida de almendra
bebidasoja|f|bebida de soja|bebida de soja
jamon|m|jamón|jamón(?! cocido)(?: serrano)?
pavococido|m|pavo cocido|pavo cocido|fiambre de pavo
york|m|jamón cocido|jamón cocido
cecina|f|cecina
bacon|m|bacón|bacón
mayonesa|f|mayonesa
ketchup|m|kétchup|kétchup|ketchup
tomatefrito|m|tomate frito|tomate frito
guacamole|m|guacamole
tomateseco|m|tomate seco|tomates? secos?
pan|m|pan|pan(?! rallado)
barra|m|pan|pan(?! rallado)|barra
molde|m|pan de molde|pan de molde|pan(?! rallado)
centeno|m|pan de centeno|pan de centeno|pan(?! rallado)
pita|m|pan de pita|pan de pita|pitas?
mollete|m|mollete|molletes?
tostado|m|pan tostado|pan tostado
cilantro|m|cilantro
perejil|m|perejil
albahaca|f|albahaca
hierbabuena|f|hierbabuena|hierbabuena|menta
eneldo|m|eneldo
oregano|m|orégano
picante|f|guindilla|guindillas?|cayena|pimentón picante
comino|m|comino
curcuma|f|cúrcuma
pimenton|m|pimentón|pimentón(?! picante)(?: dulce| ahumado)?
`.trim().split('\n')) { const [k, g, n, ...f] = l.split('|'); F[k] = { f: g[0] === 'f', p: g[1] === 'p', n, re: (f.length ? f : [n]).join('|') }; }
const L = '(?<![\\p{L}{])', R = '(?![\\p{L}}])';
const hay = (t, k) => !!F[k] && new RegExp(`${L}(?:${F[k].re})${R}`, 'iu').test(t);
const CALOR = /°C|sofr|saltea|sofrí|cuece|cocer|cocid|hierv|hornea|horno|\basa|asad|póch|poch|rehog|dora|plancha|vapor|guis(?!ant)|airfryer|cesta|hazl|haz |sartén|fuego|\bolla|estof|gratin|frí|fríe|tritura.*calient|cazuela|\[\[/i;
const frases = p => p.split(/(?<=[.;])\s+(?!\[\[)/);
const cita = (t, k) => t.includes(`{${k}}`) || hay(t, k);

// Tan parecidos que, si uno no gusta, el otro solo entra si se ha marcado que gusta
const PRIMOS = ['tomate cherry tomatetri tomateseco tomatefrito', 'cebolla cebolleta chalota', 'pimrojo pimverde piquillo asado padron', 'champinon setas', 'brocoli coliflor colbruselas', 'espinaca acelga', 'naranja mandarina', 'aceituna aceitunaverde', 'guisante haba', 'nuez almendra avellana pistacho anacardo cacahueteent cacahuete pinon', 'esparrago esparragoblanco'].map(x => x.split(' '));
export const primos = (a, b) => PRIMOS.some(x => x.includes(a) && x.includes(b));

// ——— Cuál es el mejor acompañante para cada plato
// Con qué va bien y con qué no («-») cada cosa. Lo que no se nombra, ni suma ni resta
const PEGA = lee(`
brocoli: asia ave roja azul queso -desayuno
judia: blanco azul ave roja asia guiso
esparrago: azul blanco huevo roja ave -mex
coliflor: blanco ave india oriente guiso -desayuno -mex
calabacin: blanco ave huevo ital oriente
champinon: roja ave huevo ital desayuno -blanco -azul
berenjena: roja oriente india ital -blanco -desayuno
zanahoria: ave roja guiso asia frito vegetal -desayuno
pimrojo: ave roja mex asia frito vegetal
pimverde: roja mex huevo guiso -azul
espinaca: huevo azul blanco india guiso desayuno asia
maiz: mex frito ave -blanco -guiso -ital -desayuno -oriente
lechuga: frito huevo roja mex ital
rucula: ital fiambre roja ahumado queso -asia -mex -guiso
escarola: roja blanco azul huevo fiambre -asia -mex
tomate: huevo frito azul blanco ital fiambre desayuno oriente -asia
cherry: huevo ital ahumado queso fiambre desayuno blanco
pepino: asia azul ahumado oriente india frito
repollo: asia mex frito -ital -desayuno -blanco
aguacate: mex huevo azul ahumado asia desayuno -guiso -ital -queso
arroz: asia india mex blanco guiso
quinoa: azul ave vegetal oriente blanco
cuscus: oriente india guiso ave -asia -mex
patata: roja ave blanco huevo frito -asia -mex
boniato: ave roja frito mex azul -guiso -asia
mandarina: desayuno merienda queso
kiwi: desayuno yogur ahumado
manzana: queso desayuno fiambre merienda
fresa: yogur queso merienda chocolate
naranja: desayuno frito fiambre ahumado chocolate -yogur
pera: queso fiambre desayuno chocolate
platano: desayuno chocolate yogur merienda -ahumado -fiambre -asia
uva: queso fiambre desayuno merienda
pina: fiambre asia yogur roja merienda
mango: asia yogur ahumado merienda
arandano: yogur queso desayuno merienda
frambuesa: yogur chocolate merienda queso
`);
const FAMILIA = { magra: 'ave', alitas: 'ave', pato: 'ave', roja: 'roja', casqueria: 'roja', embutido: 'roja', burger: 'roja frito', blanco: 'blanco', marisco: 'blanco', azul: 'azul', conserva: 'azul', anchoa: 'azul', ahumado: 'ahumado', huevo: 'huevo', claras: 'huevo', vegetal: 'vegetal', legumbre: 'vegetal', burgerveg: 'vegetal frito', fiambre: 'fiambre', yogur: 'yogur', queso: 'queso', cottage: 'queso' };
const LLEVA = { soja: 'asia', teriyaki: 'asia', noodles: 'asia', ramen: 'asia', jengibre: 'asia', salsamexicana: 'mex', tortillas: 'mex', guacamole: 'mex', curry: 'india', curcuma: 'india', pasta: 'ital', espagueti: 'ital', pesto: 'ital', mozzarella: 'ital', parmesano: 'ital', lasanaHecha: 'ital', canelonHecho: 'ital', rosca: 'ital', roscaLomo: 'ital', harinagarbanzo: 'india', tzatziki: 'oriente', hummus: 'oriente', granada: 'oriente', panrallado: 'frito', copos: 'frito', barbacoa: 'frito', costillaBbq: 'frito roja', nugget: 'frito ave', sanjacobo: 'frito', panperrito: 'frito', burgerpan: 'frito', ketchup: 'frito', empanadilla: 'frito', prepPollo: 'ave', prepCocido: 'guiso', prepCallos: 'guiso', caldo: 'guiso', alubia: 'guiso', garbanzo: 'guiso', chocolate: 'chocolate' };
const estilos = new Map();
// De qué va un plato: su proteína, su cocina y si es desayuno o merienda
export function estiloDe(r) {
  let s = estilos.get(r.id); if (s) return s;
  estilos.set(r.id, s = new Set());
  const mete = x => x && x.split(' ').forEach(y => s.add(y));
  for (const i of r.ing) { if (i.r === 'p' || ['queso', 'ahumado', 'fiambre'].includes(ALIMENTOS[i.k].g)) mete(FAMILIA[ALIMENTOS[i.k].g]); mete(LLEVA[i.k] || (/^pizza/.test(i.k) ? 'ital' : '')); }
  r.sab.forEach(k => mete(LLEVA[k]));
  if (/burrito|\btacos?\b|taquitos|fajitas?|quesadilla|ranchero/i.test(r.nombre)) mete('mex');
  if (/agridulce|bibimbap|bulgogi|teriyaki|poke|edamame|tailand|vietnam/i.test(r.nombre)) mete('asia');
  if (!/[CN]/.test(r.m)) mete(r.m.includes('D') ? 'desayuno' : 'merienda');
  if (s.has('asia')) s.delete('guiso');
  return s;
}
// Lo que le resta a cada cambio: cuanto más bajo, mejor le va al plato. «i» es el puesto en la lista de parecidos
export function encaje(r, k, x, i) {
  if (!aUnLado(r.id)[k]) return i * .6;
  const s = estiloDe(r), si = PEGA[x] || [], bien = si.filter(t => s.has(t)).length, mal = si.filter(t => t[0] === '-' && s.has(t.slice(1))).length;
  const orden = [CRUDO, COCINADO, APARTE].map(l => (l[k] || []).indexOf(x)).filter(n => n >= 0), lejos = orden.length ? Math.min(...orden, 5) : 5;
  const a = ALIMENTOS[k], b = ALIMENTOS[x], g = r.ing.find(y => y.k === k), kcal = g && !g.r ? Math.abs(b.n[0] * racion(k, x) - a.n[0]) * g.g / 100 : 0; // que el plato siga pesando lo mismo en el día
  return lejos * .2 - Math.min(bien, 2) * .8 + mal * 1.6 + kcal / 60;
}
// Una hoja, el maíz o el aguacate van en ración más pequeña que un tomate o un pepino; el plátano o los arándanos, más que una naranja
const RACION = { lechuga: .5, escarola: .5, rucula: .4, aguacate: .5, maiz: .5, platano: .6, uva: .75, arandano: .7, frambuesa: .7 };
export const racion = (de, a) => (RACION[a] || 1) / (RACION[de] || 1);

// Zonas de la foto que se pueden cambiar: [{ k: lo que hay, v: por qué se cambia cada cosa }]
const zonas = id => (CAPAS[id] || '').split('|').filter(Boolean).map(z => { const [k, v] = z.split(':'); return { k: k.split('+'), v: v.split('+').map(x => x.split(' ')) }; });
// Si cambia un acompañante que va a un lado, encima de la foto se pone una capa transparente con lo que lleva ahora.
// En una ensalada son dos: la hoja y lo de encima. Devuelve las capas, o null si lo cambiado no se puede enseñar en la foto
export function capasDe(r, subs = {}) {
  const cambia = k => subs[k] && subs[k] !== k, out = [], vistas = new Set();
  for (const { k, v } of zonas(r.id)) {
    if (!k.some(cambia)) continue;
    const va = k.map(x => subs[x] || x); if (!va.every((x, i) => x === k[i] || v[i].includes(x))) return null;
    va.forEach((x, i) => { out.push(`${r.id}-${k[i]}-${x}`); vistas.add(k[i]); });
  }
  const da = k => vistas.has(k) || NO_SE_NOTA.has(k) || (SIN_NOTAR[r.id] || '').split(' ').includes(k);
  return r.ing.every(i => !cambia(i.k) || !(i.r || i.g >= 40) || da(i.k)) ? out : null;
}
// Lo que va a un lado del plato se cambia por algo que también sale en la foto; lo que va dentro (un guiso, una salsa, el relleno) no se cambia: si no gusta, el plato no sale
const lados = new Map();
const aUnLado = id => { let l = lados.get(id); if (!l) lados.set(id, l = Object.fromEntries(zonas(id).flatMap(({ k, v }) => k.map((x, i) => [x, v[i]])))); return l; };
// Qué se puede cambiar en una receta y por qué: { alimento: [cambios] }
export function cambiables(r) {
  if (r.cap) return {}; // un capricho va como va: si a alguien no le gusta algo, sale otro
  const out = {}, corte = r.nombre.search(/ con /), cabeza = corte < 0 ? r.nombre : r.nombre.slice(0, corte), fijo = FIJO[r.id] || [], tiene = new Set(r.ing.map(i => i.k)), dentro = (DENTRO[r.id] || '').split(' '), lado = aUnLado(r.id);
  for (const { k, r: papel } of r.ing) {
    if (papel === 'p' || !F[k] || fijo.includes(k) || dentro.includes(k) || ALIMENTOS[k].g === 'legumbre') continue;
    const pan = ALIMENTOS[k].g === 'pan'; // el pan se cambia por otro pan aunque dé nombre al plato
    if (!pan && hay(cabeza, k)) continue;
    const calor = alFuego(r, k), solo = papel === 'c' && !new RegExp(`(?:${F[k].re}) (?:asad|frit|al horno|panadera|crujiente)`, 'iu').test(r.nombre) && r.pasos.some(p => esSolo(r, p, k)) && r.pasos.every(p => !cita(p, k) || esSolo(r, p, k) || /sirve|acompaña|sobre|monta|reparte/i.test(p));
    const xs = [...(solo ? APARTE[k] || [] : []), ...(SIEMPRE[k] || (calor ? COCINADO[k] || CRUDO[k] : CRUDO[k] || COCINADO[k]) || [])].filter((x, i, a) => !tiene.has(x) && F[x] && a.indexOf(x) === i);
    if (xs.length) out[k] = lado[k] || xs;
  }
  for (const k of r.sab) if (SABOR[k] && !hay(r.nombre, k) && !(k === 'picante' && /picante/i.test(r.nombre))) { const xs = SABOR[k].filter(x => !r.sab.includes(x)); if (xs.length) out[k] = xs; }
  return out;
}
const CALIENTES = new Set(['pollo-curry', 'fajitas', 'coliflor-pollo', 'w2-lahmacun', 'a-pizza-bbq', 'a-garbanzos-verduras', 'v2-kebab-aplastado']); // la verdura se corta en un paso y se cocina en otro que no la nombra
const SUELE = new Set('espinaca acelga champinon setas calabacin berenjena brocoli coliflor judia esparrago guisante alcachofa calabaza'.split(' ')); // casi siempre van cocinados
// ¿Se cocina o va en crudo? Si no se nombra, cuenta lo que se hace con «las verduras»
function alFuego(r, k) {
  const va = (p, f) => CALOR.test(f) || /\{(?:patata|boniato)\}/.test(f) || (/\[\[/.test(p) && /^(?:añade|echa|incorpora|suma|agrega)/i.test(f));
  const suyas = r.pasos.flatMap(p => frases(p).filter(f => cita(f, k)).map(f => va(p, f)));
  if (CALIENTES.has(r.id)) return true;
  if (SUELE.has(k) && !r.pasos.some(p => frases(p).some(f => cita(f, k) && /aliñ|ensalada|crud|muy finas/i.test(f))) && !/^ensalada/i.test(r.nombre)) return true;
  return suyas.length ? suyas.some(Boolean) : r.pasos.some(p => frases(p).some(f => /verdura|hortaliza/i.test(f) && va(p, f)));
}
// Un paso que solo habla de ese acompañante (la grasa, el ajo y la sal no cuentan)
const NEUTRO = new Set(['aove', 'ajo', 'limon', 'mantequilla']);
function esSolo(r, p, k) {
  if (p !== r.pasos.find(x => cita(x, k)) || /^(?:añade|incorpora|agrega|echa|junta|suma)|todo|añád|mezcla con|verdura|carne|pescado|ensalada|salsa|guiso|caldo|masa|mezclal|hasta aquí|sirve|en la misma|relleno|rellena|reparte|monta|cubre/i.test(p)) return false;
  return r.ing.every(i => i.k === k || NEUTRO.has(i.k) || !(cita(p, i.k) || p.toLowerCase().includes(ALIMENTOS[i.k].nombre.toLowerCase().split(' ')[0])));
}
// Cómo se prepara lo que entra cuando tenía un paso para él solo: minutos al vapor o cocido, en airfryer, al horno y en sartén
const MIN = { judia: [8, 10, 18, 8], esparrago: [5, 8, 12, 6], brocoli: [6, 8, 18, 6], coliflor: [9, 13, 25, 9], calabacin: [5, 11, 18, 7], berenjena: [8, 14, 25, 10], champinon: [6, 10, 15, 7], setas: [6, 9, 15, 7], zanahoria: [10, 14, 28, 9], pimrojo: [8, 11, 22, 8], pimverde: [8, 11, 22, 8], guisante: [6, 8, 12, 5], haba: [8, 9, 14, 7], espinaca: [3, 4, 6, 3], acelga: [7, 6, 10, 6], repollo: [10, 12, 22, 9], puerro: [10, 11, 22, 9], cebolla: [10, 11, 22, 10], calabaza: [12, 15, 28, 11], patata: [18, 18, 35, 18], boniato: [15, 15, 30, 14], maiz: [4, 8, 12, 4] };
const FORMA = { brocoli: 'en ramilletes', coliflor: 'en ramilletes', judia: 'en trozos', esparrago: 'en trozos', champinon: 'en cuartos', setas: 'en tiras', patata: 'en dados', boniato: 'en dados', zanahoria: 'en bastones', repollo: 'en tiras', acelga: 'en tiras', pimrojo: 'en tiras', pimverde: 'en tiras', calabacin: 'en medias lunas', berenjena: 'en dados', puerro: 'en rodajas', calabaza: 'en dados', cebolla: 'en gajos' };
function prepara(k, p, r) {
  const c = `{${k}}`;
  const frio = /enfr/i.test(p) ? ' Deja que se enfríe.' : '';
  if (k === 'arroz') return `Cuece ${c}.${frio} [[16]]`;
  if (k === 'quinoa') return `Enjuaga ${c} y cuécela hasta que se abra.${frio} [[15]]`;
  if (k === 'cuscus') return `Hidrata ${c} con agua hirviendo, tapa y deja que repose.${frio} [[5]]`;
  const m = MIN[k]; if (!m || !/\[\[/.test(p)) return null;
  if (/microondas/i.test(p)) return ['patata', 'boniato', 'yuca'].includes(k) ? `Haz ${c} en trozos al microondas, con tapa. [[9]]` : `Cuece al vapor ${FORMA[k] ? `${c} ${FORMA[k]}` : c}. [[${m[0]}]]`;
  const t = FORMA[k] ? `${c} ${FORMA[k]}` : c, aire = /airfryer|cesta|freidora/i.test(p) || r.o === 'A', horno = /horn|(?:^|[^\p{L}])[aá]sa/iu.test(p), sarten = /saltea|sartén|plancha|dora|rehoga|fuego fuerte/i.test(p), temp = /(\d{3}) ?°C/.exec(p)?.[1];
  if (sarten || /pocha|sofrí|rehog/i.test(p)) return null; // en la sartén vale lo que ya dice el paso
  if (aire) return `Haz ${t} en la airfryer a ${temp || 190} °C, con un poco de aceite y moviendo la cesta. [[${m[1]}]]`;
  if (horno) return `Asa ${t} con un poco de aceite a ${temp || 200} °C. [[${m[2]}]]`;
  return `Cuece al vapor ${t}. [[${m[0]}]]`;
}

// ——— Textos
const ART = { el: 0, la: 0, los: 0, las: 0, un: 1, una: 1, unos: 1, unas: 1, del: 2, al: 3 };
const articulo = (a, x) => { const t = ART[a.toLowerCase()], i = (x.p ? 2 : 0) + (x.f ? 1 : 0), el = ['el', 'la', 'los', 'las'][i]; const s = t === 1 ? ['un', 'una', 'unos', 'unas'][i] : t === 2 ? (i ? `de ${el}` : 'del') : t === 3 ? (i ? `a ${el}` : 'al') : el; return /^[A-Z]/.test(a) ? s[0].toUpperCase() + s.slice(1) : s; };
const PART = '(?:saltead|picad|rallad|laminad|cortad|lavad|escurrid|cocid|asad|salad|tostad|trocead|machacad|triturad|aliñad|pelad|partid|desmenuzad|pochad|dorad|fin|crud|tiern|enter|sec|congelad|descongelad|templad|calient|roj|verd)';
const CORTE = '(?: (?:en|a) (?:ramilletes(?: pequeños)?|cogollos|hojas|láminas(?: finas)?|dados(?: pequeños)?|tiras(?: finas)?|bastones|gajos|rodajas(?: finas)?|cuartos|mitades|trozos|cubos|juliana|cintas|medias lunas|hebras)| panaderas?| a lo pobre| paja)?';
const acuerda = (adj, x) => adj.replace(/(o|a|os|as)$/, x.p ? (x.f ? 'as' : 'os') : x.f ? 'a' : 'o');
// Lo que no se corta así: ni la rúcula va en rodajas ni el maíz rallado
const HOJA = new Set(['lechuga', 'rucula', 'escarola', 'espinaca', 'acelga', 'endivia']), RALLA = new Set(['zanahoria', 'repollo', 'lombarda', 'remolacha', 'calabacin']);
const ENTERO = new Set(['maiz', 'cherry', 'brocoli', 'coliflor', 'judia', 'esparrago', 'champinon', 'setas', 'guisante', 'uva', 'arandano', 'frambuesa', 'mora', 'frutosrojos', 'granada']);
const SIN_GAJOS = new Set(['platano', 'kiwi', 'fresa', 'pina', 'mango', 'papaya', 'melon']);
const noVa = (corte, k) => SOLO_SUYO.test(corte) || (!!corte && (HOJA.has(k) || ENTERO.has(k) || (SIN_GAJOS.has(k) && /gajos/.test(corte)) || (k === 'aguacate' && /tiras|bastones/.test(corte)) || (k === 'tomate' && /tiras|bastones|juliana/.test(corte)) || (k === 'repollo' && !/tiras|juliana/.test(corte))));
const adjetivos = (adj, k) => { const no = [!RALLA.has(k) && 'rallad', (HOJA.has(k) || ['maiz', 'cherry', 'aguacate'].includes(k)) && 'crud'].filter(Boolean); return no.length ? adj.replace(new RegExp(` (?:y |muy |bien )?(?:${no.join('|')})(?:o|a|os|as)${R}`, 'giu'), '') : adj; };
const SOLO_SUYO = /ramilletes|cogollos|hojas|hebras|panadera|pobre|paja/; // formas de cortar que solo valen para lo que había
// Lo que sigue al nombre cambiado y se refiere a él: «hazla», «tapada», «hasta que estén tiernas»
const pega = (f, p) => (f ? 'a' : 'o') + (p ? 's' : '');
function concuerda(t, de, a) {
  t = t.replace(new RegExp(`^(?: (?:o |y |muy )?${PART}(?:o|a|os|as)${R})+`, 'iu'), m => m.replace(new RegExp(`${PART}(?:o|a|os|as)${R}`, 'giu'), x => acuerda(x, a)));
  const vieja = pega(de.f, de.p), nueva = pega(a.f, a.p);
  if (vieja !== nueva) t = t.replace(new RegExp(`${L}((?:\\p{L}*[áéíóú]\\p{L}*?|haz|pon)l)${vieja}${R}`, 'giu'), `$1${nueva}`).replace(new RegExp(`((?:, |quede[n]? |esté[n]? |bien |muy |un poco )(?:tapad|cocid|asad|escurrid|rallad|picad|pelad|trocead|aliñad|salad|dorad|tiern|crujient|blandit|enter|hech|bland))${vieja}${R}`, 'giu'), `$1${nueva}`);
  if (de.p !== a.p) t = a.p ? t.replace(/(hasta que|cuando) (esté|quede|se dore|se ablande|se haga)(?!\p{L})/giu, '$1 $2n') : t.replace(/(hasta que|cuando) (esté|quede|se dore|se ablande|se haga)n(?!\p{L})/giu, '$1 $2');
  return de.p && !a.p ? t.replace(new RegExp(`${L}(crujient)es${R}`, 'giu'), '$1e') : t;
}
const largo = re => re.replace(/\(\?[^)]*(?:\([^)]*\)[^)]*)*\)/g, '').length; // lo que se lee, sin las excepciones
// Cambia en un texto unos alimentos por otros, con su artículo, y acuerda lo que va detrás
export function reescribe(t, r, subs) {
  const ks = Object.keys(subs).filter(k => F[k] && F[subs[k]]); if (!ks.length) return t;
  const todos = [...r.ing.map(i => i.k), ...r.sab].filter(k => F[k]);
  const otro = new RegExp(`\\{|${[...new Set(todos.map(k => F[k].re))].map(re => `${L}(?:${re})${R}`).join('|')}`, 'iu'), sello = (de, a) => `\u0003${[de.f, de.p, a.f, a.p].map(Number).join('')}\u0004`;
  for (const k of ks) t = t.replaceAll(`{${k}}`, `\u0001${ks.indexOf(k)}\u0002${sello(F[k], F[subs[k]])}`);
  // Las formas largas antes que las cortas («pimientos asados» antes que «pimientos»)
  const formas = todos.flatMap(k => F[k].re.split(/\|(?![^(]*\))/).map(re => ({ k, re }))).sort((a, b) => largo(b.re) - largo(a.re)), vistas = [...new Set(formas.map(f => f.re))];
  if (vistas.length) t = t.replace(new RegExp(`(?:${L}(el|la|los|las|un|una|unos|unas|del|al) )?${L}(${vistas.join('|')})${R}((?: (?:y |muy |bien )?${PART}(?:o|a|os|as)${R})*)(${CORTE})`, 'giu'), (todo, art, n, adj, corte, donde, entero) => {
    const due = todos.filter(k => new RegExp(`^(?:${F[k].re})$`, 'iu').test(n)); if (!due.some(k => subs[k] && F[subs[k]])) return todo;
    const plural = /s$/i.test(n) && due.length > 1 && !/ /.test(n.trim()), quienes = plural ? due : [due.find(k => subs[k]) && due.length > 1 && !/ /.test(n) ? due.find(k => subs[k]) : due[0]];
    if (!quienes.some(k => subs[k] && F[subs[k]])) return todo;
    const xs = quienes.map(k => F[subs[k] && F[subs[k]] ? subs[k] : k]).filter((x, i, a) => a.indexOf(x) === i);
    const s = xs.map((x, i) => (art ? articulo(i ? art.toLowerCase() : art, x) + ' ' : '') + x.n).join(/^ y /.test(entero.slice(donde + todo.length)) ? ', ' : '\u0005'), mayus = !art && /^\p{Lu}/u.test(n);
    const kk = subs[quienes[0]] || quienes[0]; adj = adjetivos(adj, kk);
    const cola = xs.length > 1 ? { f: xs.every(x => x.f), p: true } : xs[0];
    return (mayus ? s[0].toUpperCase() + s.slice(1) : s) + adj.replace(new RegExp(`${PART}(?:o|a|os|as)${R}`, 'giu'), a => acuerda(a, cola)) + (noVa(corte, kk) ? '' : corte) + sello({ f: F[quienes[0]].f, p: /s$/i.test(n) }, cola);
  });
  // Detrás de una cantidad: «200 g de judías verdes» no va en ramilletes
  t = t.replace(new RegExp(`\u0001(\\w+)\u0002(\u0003\\d+\u0004)((?: (?:y |muy |bien )?${PART}(?:o|a|os|as)${R})*)(${CORTE})`, 'giu'), (_, i, sell, adj, corte) => { const k = subs[ks[i]]; return `{${k}}${adjetivos(adj, k).replace(new RegExp(`${PART}(?:o|a|os|as)${R}`, 'giu'), a => acuerda(a, F[k]))}${noVa(corte, k) ? '' : corte}${sell}`; });
  t = t.replace(/ y ([^,.;:]{1,40})\u0005/gu, ', $1 y ').replaceAll('\u0005', ' y '); // «a, b y c»
  const [primero, ...resto] = t.split('\u0003');
  return primero + resto.map(x => { const [a, b, c, d] = [...x].map(y => y === '1'), z = x.slice(5), fin = z.search(otro), i = fin < 0 ? z.length : fin; return concuerda(z.slice(0, i), { f: a, p: b }, { f: c, p: d }) + z.slice(i); }).join('');
}
const cruza = (r, subs) => Object.fromEntries(Object.entries(subs).filter(([a, b]) => a !== b && (r.ing.some(i => i.k === a) || r.sab.includes(a))));
export function pasosDe(r, subs0 = {}) {
  const subs = cruza(r, subs0); if (!Object.keys(subs).length) return r.pasos;
  return r.pasos.map(p => {
    const k = Object.keys(subs).find(k => r.ing.some(i => i.k === k) && esSolo(r, p, k)), nuevo = k && prepara(subs[k], p, r);
    // Lo que no sale en F (proteínas y demás cambios a mano) se queda como está escrito, con la cantidad nueva
    if (nuevo) return nuevo;
    const t = reescribe(p, r, subs).replace(/\{(\w+)\}/g, (m, q) => subs[q] ? `{${subs[q]}}` : m);
    // Si en el paso no hay otra cosa al fuego, el tiempo es el de lo que entra
    const q = Object.keys(subs).find(x => cita(p, x) && MIN[x] && MIN[subs[x]]), sola = q && r.ing.every(i => i.k === q || NEUTRO.has(i.k) || !(cita(p, i.k) || p.toLowerCase().includes(ALIMENTOS[i.k].nombre.toLowerCase().split(' ')[0])));
    const modo = /airfryer|cesta/i.test(p) || (r.o === 'A' && !/vapor|sartén|plancha/i.test(p)) ? 1 : /horn|(?:^|[^\p{L}])[aá]sa/iu.test(p) ? 2 : /saltea|sartén|plancha|dora|rehoga/i.test(p) ? 3 : 0;
    const lento = q && !sola && !modo && CALOR.test(p) && p === r.pasos.find(x => cita(x, q)) && MIN[subs[q]][0] > Math.max(+(/\[\[(\d+)/.exec(p)?.[1] || 0), MIN[q][0]) + 1 ? F[subs[q]] : null;
    if (lento) return t.replace(/( \[\[\d+\]\])?$/, (_, m = '') => ` Si ${articulo('el', lento)} ${lento.n} ${lento.p ? 'siguen dur' : 'sigue dur'}${pega(lento.f, lento.p)}, unos minutos más.${m}`);
    return sola ? t.replace(/\[\[(\d+)\]\]/, (_, n) => `[[${Math.max(2, Math.round(n * Math.min(2, Math.max(.5, MIN[subs[q]][modo] / MIN[q][modo]))))}]]`) : t;
  });
}
// El nombre dice lo que lleva de verdad. Devuelve también lo principal que cambia sin salir en el nombre
export function nombreDe(r, subs0 = {}) {
  const subs = cruza(r, subs0); if (!Object.keys(subs).length) return r.nombre;
  const n = reescribe(r.nombre, r, subs), fuera = Object.keys(subs).filter(k => r.ing.some(i => i.k === k && i.r) && !(F[k] && F[subs[k]] && hay(r.nombre, k)) && !(ALIMENTOS[k].g === 'pan' && ALIMENTOS[subs[k]].g === 'pan'));
  return fuera.length ? `${n} (con ${fuera.map(k => (F[subs[k]]?.n || ALIMENTOS[subs[k]].nombre.toLowerCase())).join(' y ')})` : n;
}
export const basicosDe = (r, subs0 = {}) => { const subs = Object.fromEntries(Object.entries(subs0).filter(([k]) => r.sab.includes(k))); return r.basicos ? reescribe(r.basicos, r, subs) : ''; };
export const nombreCorto = k => F[k]?.n || ALIMENTOS[k].nombre.toLowerCase();
