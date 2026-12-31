// Hace datos/micros.js: vitaminas, minerales y demás de cada alimento, por 100 g.
// Fuente: USDA National Nutrient Database for Standard Reference, Release 28 (dominio público). Hace falta su ABBREV.txt, que no se guarda aquí
// (está, por ejemplo, en el paquete de npm fda-nutrient-database): node dieta/herramientas/micros.mjs ruta/ABBREV.txt
// Cada alimento: el código del suyo en la tabla (*factor si lleva más o menos agua, + para mezclar, -D sin la vitamina D que allí se añade, ~otro para tomar de ahí lo que le falte) o, si es un plato preparado, sus gramos por 100 g.
// Se usan panes, pasta y harinas sin enriquecer, porque en España no se enriquecen.
import { readFileSync, writeFileSync } from 'node:fs';
export const MAPA = Object.fromEntries(`
pollo=05062 contramuslo=05096 pavo=05219 ternera=23617 guiso=13349 picada=23567 cerdo=10060 pollopicado=05332 conejo=17177 cordero=17310 salmon=15236 merluza=15132
lubina=15091 sardinas=15088 atunfresco=15123 trucha=15240 ahumado=15077 pulpo=15166 bacalao=15015 gambas=15270~15149 calamar=15175 mejillon=15164 atun=15184~15121 sardinillas=15088
berberecho=15160*.5 jamon=10136*1.6 pavococido=07081 parmesano=01033 mozzarella=01026 feta=01019 fresco=01228*.6 cottage=01015 requeson=01036 burrata=01026*.8 untar=43274
fundir=01029 chorizo=07019 panceta=10123 huevo=01123 yogur=01116 griego=01293 batido=01256 kefir=01116 leche=01174 nata=01049 mantequilla=01145 tofu=16426 pan=18075
tortillas=18363 pita=18413~18033 burgerpan=18413~18033 arroz=20444 pasta=20420~20120 espagueti=20420~20120 noodles=20133 quinoa=20035 cuscus=20028 fideos=20420~20120 lasana=20420~20120 gnocchi=11365*1.4
avena=20038~08120 garbanzo=16057*.73 lenteja=16070*.82 lentejaseca=16069 alubia=16046*.67 alubiaroja=16033*.79 sojatex=16117 maiz=11172 piquillo=11916 tomateseco=11956
aceituna=09193 pesto=aove:40,albahaca:25,parmesano:15,pinon:10 tahini=12171 miel=19296 chia=12006 cacao=19165 datil=09087 pistacho=12151 panrallado=18413~18033*1.35 chips=19811
tomatetri=11531 aove=04053 nuez=12155 almendra=12061 cacahuete=16398 soja=16123 coco=12118 caldo=06413 chocolate=19904 tomate=11529 cherry=11529 cebolla=11282 ajo=11215
pimrojo=11821 pimverde=11333 calabacin=11477 berenjena=11209 brocoli=11090 coliflor=11135 zanahoria=11124 espinaca=11457 lechuga=11253 champinon=11260 setas=11987
repollo=11109 remolacha=11081 judia=11052 pepino=11205 aguacate=09038 calabaza=11485 puerro=11246 esparrago=11011 patata=11352 boniato=11507 limon=09150 guisante=11304
alcachofa=11007 platano=09040 manzana=09003 pera=09252 mandarina=09218 naranja=09200 kiwi=09148 arandano=09050 fresa=09316 mango=09176 pina=09266 frambuesa=09302
prepLentejas=lenteja:75,zanahoria:10,cebolla:8,chorizo:4,aove:2 prepTortilla=patata:55,huevo:35,aove:7,cebolla:3 prepPollo=pollo:85,aove:3
prepGazpacho=tomate:75,pimverde:8,pepino:10,aove:3 prepCrema=calabacin:35,calabaza:25,puerro:15,patata:10,aove:2 hummus=16158*1.3 muslo=05066 alitas=05100 pavocontra=05726
codorniz=05157 magret=05145 higadopollo=05027 higado=13325 burgerave=05332 burgervaca=23572 mixta=23567*.5+10219*.5 secreto=10080 costilla=10187 chuleta=10044
carrillera=23513 entrecot=23232 paletilla=17230 carpaccio=23617 longaniza=10219 morcilla=07005 rape=15054 lenguado=15028 rodaballo=15129 corvina=15020 gallineta=15057
bacaladilla=15132 emperador=15110 bacalaomigas=15015 almeja=15157 surimi=15138 sardinaahumada=15042 boqueron=15001 anchoa=15002 caballa=15046 bonito=15124 alga=11669
york=07029 cecina=13350*1.4 lomoembuchado=10136*1.6 fuet=07926 bacon=10123 salchicha=07939 sobrasada=07019 pate=07055 cabra=01159 semicurado=01157 emmental=01022
brie=01006 azul=01004 provolone=01035 mascarpone=01017 frescocero=01014 claras=01124 huevocodorniz=01140 yogurprot=01256 yogurcabra=01106-D yogursoja=16120 cuajada=01211
bebidasoja=16120 bebidaavena=08121*.5 bebidaalmendra=12061*0.03 seitan=48052*0.3 edamame=11212 burgerveg=garbanzo:40,avena:12,zanahoria:20,cebolla:10,aove:5
cebolleta=11291 chalota=11677 acelga=11147 lombarda=11112 colbruselas=11098 apio=11143 rabanito=11429 endivia=11151 escarola=11213 rucula=11959 padron=11333 mazorca=11167
castana=12098 yuca=11134 machoplatano=09277 ajete=11291 haba=11088 menestra=11583 esparragoblanco=11015 asado=11916 palmito=11961 cardo=11122 chucrut=11439 lima=09159
guacamole=09038 uva=09132 melon=09184 pomelo=09111 papaya=09226 cereza=09070 mora=09042 frutosrojos=09302 granada=09286 caqui=09263 sandia=09326 melocoton=09236
ciruela=09279 albaricoque=09021 higo=09089 pasa=09298 ciruelapasa=09291 orejon=09032 higoseco=09094 avellana=12120 anacardo=12087 cacahueteent=16087 pinon=12147
pipagirasol=12036 pipacalabaza=12014 sesamo=12023 lino=12220 pastalegumbre=16069 pastafresca=20420~20120*.77 rellena=pasta:52,requeson:35 ramen=20116 fideofino=20420~20120
polenta=20020 harina=20080 harinagarbanzo=16157 copos=20020 muesli=08037*.8 garrofon=16072 altramuz=16077 molde=18075 centeno=18060 barra=18413~18033 tostado=18076*1.2
mollete=18413~18033 bagel=18407 tortitas=19816 masapizza=18413~18033 hojaldre=18337*.7 filo=18413~18033*1.1 empanadilla=18413~18033 tomatefrito=11549 salsamexicana=06164 mayonesa=04025
ketchup=11935 barbacoa=06150 teriyaki=06112 allioli=04025*.9 tzatziki=griego:75,pepino:20,aove:3 caldopescado=06183 caldoverdura=06700 aceitecoco=04047 aceitunaverde=09195
mermelada=19297 membrillo=09296 cremacacao=19125 galleta=18178 palomita=19806 gelatina=19177 pizzaJamon=masapizza:55,tomatetri:15,mozzarella:18,york:12
pizzaQuesos=masapizza:55,tomatetri:10,mozzarella:15,emmental:12,azul:4 pizzaBarbacoa=masapizza:55,barbacoa:12,mozzarella:15,picada:15
pizzaAtun=masapizza:55,tomatetri:12,mozzarella:15,atun:10,bacon:6 pizzaCarbonara=masapizza:55,nata:12,mozzarella:18,bacon:10
pizzaPollo=masapizza:52,tomatetri:10,mozzarella:16,pollo:14,bacon:6 pizzaPepperoni=masapizza:52,tomatetri:12,mozzarella:20,chorizo:14
pizzaKebab=masapizza:52,tomatetri:10,mozzarella:14,picada:18 rosca=masapizza:58,mozzarella:18,jamon:12 roscaLomo=masapizza:58,mozzarella:14,cerdo:14,bacon:8
lasanaHecha=pasta:12,picada:20,tomatetri:25,leche:30,emmental:5 canelonHecho=pasta:12,picada:22,tomatetri:10,leche:42,emmental:4 nugget=pollo:52,panrallado:25,aove:7
croqueta=leche:55,harina:12,jamon:8,panrallado:15,aove:7 sanjacobo=york:35,emmental:18,panrallado:30,aove:5 tequeno=fundir:45,masapizza:45,aove:7
brava=patata:78,mayonesa:8,tomatefrito:12 patataKebab=patata:65,picada:20,mayonesa:5 empanadaAtun=masapizza:58,atun:18,tomatefrito:12,cebolla:8,aove:8
sushi=arroz:25,salmon:14,pepino:5,aguacate:4 pulled=secreto:75,barbacoa:18 costillaBbq=costilla:78,barbacoa:18 patataHorno=patata:140,aove:5 panperrito=18413~18033
cebollafrita=cebolla:90,harina:20,aove:40 ranchera=04639 helado=19095 churro=18248*.5 mochi=helado:55,arroz:20 berlina=18255 burgerpollo=pollo:60,panrallado:14,aove:9
pollocrispy=pollo:60,panrallado:25,aove:4 fingerqueso=fundir:45,panrallado:35,aove:5 chistorra=07019 fideosinst=06583 salsaburger=04017 brioche=18027 natamontada=01054
coulant=18101 tartaqueso=18147 tiramisu=18147*.7 gofre=18403 napolitana=18239 cookies=18422~18159 galletacacao=18166 golosina=19106 palomitacaramelo=19039 almendrado=19089
prepSalmorejo=tomate:62,barra:18,aove:6,ajo:1 prepGyoza=cerdo:25,masapizza:42,repollo:22,aove:3 prepPoke=arroz:20,salmon:20,aguacate:10,pepino:10,edamame:8
prepCocido=garbanzo:40,guiso:14,patata:15,zanahoria:8,chorizo:4 prepFabada=alubia:60,chorizo:7,morcilla:4,panceta:3
prepTabule=cuscus:25,tomate:25,pepino:12,perejil:5,aove:4 prepCallos=york:35,garbanzo:20,chorizo:6 picante=02031 curry=02015 comino=02014 curcuma=02043 canela=02010
pimenton=02028 jengibre=11216 cilantro=11165 perejil=11297 albahaca=02044 hierbabuena=02065 eneldo=02017 oregano=02027 mostaza=02046 vinagre=02053 vino=14106 azafran=02037
encurtido=11947 cafe=14209
`.trim().split(/\s+/).map(x => x.split('=')));
// Columnas de ABBREV.txt, en el orden de NUTRIENTES (nutrientes.js)
const COL = { azucar: 9, satu: 44, chol: 47, ca: 10, fe: 11, mg: 12, p: 13, k: 14, na: 15, zn: 16, cu: 17, mn: 18, se: 19, c: 20, b1: 21, b2: 22, b3: 23, b5: 24, b6: 25, b9: 28, b12: 31, a: 33, d: 41, e: 40, vk: 43, colina: 30 };
if (import.meta.url === `file://${process.argv[1]}`) {
  const T = Object.fromEntries(readFileSync(process.argv[2], 'latin1').split('\n').filter(Boolean).map(l => l.split('^').map(x => x.replace(/^~|~\r?$|\r$/g, ''))).map(c => [c[0], c]));
  const de = k => {
    const m = MAPA[k]; if (!m) throw new Error('Sin datos: ' + k);
    if (m.includes(':')) { const t = {}; for (const x of m.split(',')) { const [q, g] = x.split(':'), y = de(q); for (const c in COL) t[c] = (t[c] || 0) + y[c] * g / 100; } return t; }
    const t = Object.fromEntries(Object.keys(COL).map(c => [c, 0]));
    for (const x of m.split('+')) { let [, id, sin, otro, f] = x.match(/^(\d{5})(-D)?(?:~(\d{5}))?(?:\*([\d.]+))?$/), r = T[id]; if (!r || otro && !T[otro]) throw new Error(k + ' ' + id); if (otro) r = r.map((v, i) => v === '' ? T[otro][i] : v); for (const c in COL) t[c] += (sin && c === 'd' ? 0 : c === 'b3' ? (+r[23] || 0) + (+r[4] || 0) * .18 : +r[COL[c]] || 0) * (+f || 1); } // niacina: también la que sale del triptófano de la proteína
    return t;
  };
  const corto = v => v === 0 ? 0 : +v.toPrecision(3);
  const { ALIMENTOS } = await import('../datos/alimentos.js');
  writeFileSync(new URL('../datos/micros.js', import.meta.url), `// Hecho por herramientas/micros.mjs con datos del USDA (SR28). Por 100 g: ${Object.keys(COL).join(', ')}\nexport const COLUMNAS = ${JSON.stringify(Object.keys(COL))};\nexport const MICROS = {\n${Object.keys(ALIMENTOS).map(k => `${k}:[${Object.values(de(k)).map(corto).join(',')}]`).join(',\n')}\n};\n`);
  console.log('datos/micros.js hecho');
}
