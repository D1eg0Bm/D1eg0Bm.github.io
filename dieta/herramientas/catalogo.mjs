// Genera datos/catalogo.json con productos reales de Mercadona y su nota de calidad.
// Uso: MERCADONA_ALMACEN=<código> node dieta/herramientas/catalogo.mjs
// Con SOLO_NUEVOS=1 respeta las fichas que ya hay en catalogo.json y solo añade las que faltan, con el precio de tienda.json (o el de la ficha, si no está). No necesita almacén.
// El almacén depende de tu zona. Va en una variable para no publicarlo en el repositorio.
// Fuentes: tienda.mercadona.es (vía no oficial) y world.openfoodfacts.org (licencia ODbL).
import { execFile } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { ALIMENTOS } from '../datos/alimentos.js';

const wh = process.env.MERCADONA_ALMACEN;
if (!wh && !process.env.SOLO_NUEVOS) { console.error('Falta MERCADONA_ALMACEN'); process.exit(1); }
const CACHE = process.env.CACHE || '/tmp/dieta-cache.json';
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE)) : {};
const pausa = ms => new Promise(r => setTimeout(r, ms));
const pide = url => new Promise(r => execFile('curl', ['-sS', '-m', '25', '--retry', '2', url], { maxBuffer: 1e8 }, (e, out) => {
  try { r(JSON.parse(out)); } catch { r(null); }
}));
const limpia = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const lee = f => JSON.parse(readFileSync(new URL(`../datos/${f}.json`, import.meta.url)));
const hechos = process.env.SOLO_NUEVOS ? lee('catalogo') : { productos: {}, fecha: '' }, precioDe = process.env.SOLO_NUEVOS ? Object.fromEntries(lee('tienda').p.filter(x => x.length > 4).map(x => [x[0], x[4]])) : {};
const ids = [...new Set(Object.values(ALIMENTOS).filter(a => !a.temp).flatMap(a => a.ids))].filter(id => !hechos.productos[id]);
for (let i = 0; i < ids.length; i += 5) {
  await Promise.all(ids.slice(i, i + 5).map(async id => {
    if (!cache['m' + id]) cache['m' + id] = await pide(`https://tienda.mercadona.es/api/products/${id}/?lang=es${wh ? `&wh=${wh}` : ''}`);
  }));
}
writeFileSync(CACHE, JSON.stringify(cache));
const eans = ids.map(id => cache['m' + id]?.ean).filter(e => e && !/^2/.test(e) && cache['o' + e] === undefined);
console.log('productos', ids.length, 'fichas por pedir a Open Food Facts', eans.length);
for (let i = 0; i < eans.length; i += 3) { // por debajo de su límite de 100 lecturas por minuto
  const t = Date.now();
  await Promise.all(eans.slice(i, i + 3).map(async e => {
    const r = await pide(`https://world.openfoodfacts.org/api/v2/product/${e}?fields=nutriments,nova_group,nutriscore_grade`);
    if (r) cache['o' + e] = r.product || null;
  }));
  if (i % 30 === 0) writeFileSync(CACHE, JSON.stringify(cache));
  await pausa(Math.max(0, 1900 - (Date.now() - t)));
}
writeFileSync(CACHE, JSON.stringify(cache));

const FRESCO = a => a.pasillo <= 2;
const tope = (x, a, b) => Math.max(a, Math.min(b, x));

export function valora(m, off, a) {
  const mas = [], menos = [];
  const ing = limpia(m.nutrition_information?.ingredients).toLowerCase();
  const nombre = m.display_name.toLowerCase();
  const partes = ing ? ing.replace(/\([^)]*\)/g, '').split(/[,;]/).filter(x => x.trim()).length : 0;
  const simple = partes <= 1 && (FRESCO(a) || partes === 1);
  // 1) Perfil nutricional: solo se acepta la ficha si es coherente con el alimento
  const u = off?.nutriments || {};
  const v = k => typeof u[k + '_100g'] === 'number' ? u[k + '_100g'] : null;
  const kcal = v('energy-kcal'), P = v('proteins'), C = v('carbohydrates'), F = v('fat');
  let ok = [kcal, P, C, F].every(x => x !== null);
  if (ok) {
    const at = 4 * P + 4 * C + 9 * F;
    if (Math.abs(at - kcal) > Math.max(35, kcal * .25)) ok = false;
    if (Math.abs(kcal - a.n[0]) > Math.max(45, a.n[0] * .45)) ok = false;
    if (a.n[1] >= 5 && (P < a.n[1] * .5 || P > a.n[1] * 1.8)) ok = false;
  }
  let nut;
  const entero = simple && (FRESCO(a) || a.g === 'huevo'); // alimento sin transformar: la ficha no distingue unos de otros
  if (entero) nut = .8;
  else if (ok) {
    const sal = v('salt') ?? 0, sat = v('saturated-fat') ?? 0, az = v('sugars') ?? 0, fib = v('fiber') ?? a.n[4];
    nut = .72;
    nut -= tope(sal / 2.5, 0, 1) * .3;
    if (a.g !== 'aceite') nut -= tope((sat - a.n[3] * .35) / 6, 0, 1) * .15;
    nut -= tope((az - (['yogur', 'leche'].includes(a.g) ? 5 : a.g === 'fruta' ? 15 : 3)) / 12, 0, 1) * .3;
    if (a.n[1] >= 5) nut += tope((P / a.n[1] - 1) * .6, -.15, .15);
    if (['cereal', 'pan', 'avena', 'legumbre'].includes(a.g)) nut += tope((fib - a.n[4] * .5) / 8, -.1, .16);
    if (sal > 1.2) menos.push(`Bastante sal: ${sal.toFixed(1).replace('.', ',')} g por 100 g`);
    else if (sal <= .3 && !FRESCO(a) && a.g !== 'aceite') mas.push('Poca sal');
    if (fib >= 6 && ['cereal', 'pan', 'avena', 'legumbre'].includes(a.g)) mas.push(`Mucha fibra: ${String(Math.round(fib * 10) / 10).replace('.', ',')} g por 100 g`);
    if (a.n[1] >= 5 && P >= a.n[1] * 1.08) mas.push(`Más proteína que la media: ${String(Math.round(P * 10) / 10).replace('.', ',')} g por 100 g`);
  } else if (FRESCO(a) || simple) nut = .8;
  else nut = .55;
  // 2) Ingredientes y procesado
  let pro = simple ? 1 : ing ? tope(1 - (partes - 2) * .05, .45, .95) : .5;
  const aditivos = (ing.match(/\be-?\s?\d{3}/g) || []).length + (/(emulgente|conservador|estabilizante|potenciador|colorante|edulcorante)/.test(ing) ? 1 : 0);
  if (aditivos) { pro -= tope(aditivos * .08, .08, .32); menos.push('Lleva aditivos'); }
  if (/az[uú]car|jarabe|dextrosa/.test(ing) && a.g !== 'fruta') { pro -= .15; menos.push('Lleva azúcar añadido'); }
  if (/aceite de girasol|aceite de palma/.test(ing)) { pro -= .12; menos.push('Usa aceite refinado'); }
  if (/aceite de oliva virgen extra/.test(ing) && a.g !== 'aceite') { pro += .06; mas.push('Con aceite de oliva virgen extra'); }
  if (off?.nova_group === 4 && !FRESCO(a)) { pro -= .15; menos.push('Ultraprocesado según NOVA'); }
  if (/adobad|marinad|empanad/.test(nombre)) pro -= .2;
  pro = tope(pro, 0, 1);
  if (simple && !FRESCO(a)) mas.push('Un solo ingrediente');
  else if (!simple && partes && partes <= 3) mas.push(`Solo ${partes} ingredientes`);
  // 3) Micronutrientes típicos: solo cuando la variante aporta algo distinto
  let mic = .6;
  if (/integral/.test(nombre)) { mic += .3; mas.push('Integral'); }
  if (/campera/.test(nombre)) { mic += .4; pro = 1; mas.push('Gallinas camperas'); }
  if (/virgen extra/.test(nombre)) mic += .3;
  if (/calcio/.test(nombre)) { mic += .15; mas.push('Con calcio añadido'); }
  if (/ultracongelad|congelad/.test(nombre)) mic += .05;
  if (['azul', 'legumbre', 'hoja'].includes(a.g)) mic += .2;
  // 4) Origen y transparencia
  const origen = limpia(m.origin || m.details?.origin);
  let ori = .25;
  if (origen) ori += .35;
  if (/espa[ñn]a|canarias|trev[eé]lez/i.test(origen)) { ori += .2; mas.push('Origen España'); }
  if (/campera/.test(nombre)) ori += .25;
  if (/certificado/.test(nombre)) { ori += .2; mas.push('Cría certificada'); }
  if (ing || FRESCO(a)) ori += .15;
  const nota = Math.round(45 * tope(nut, 0, 1) + 35 * pro + 10 * tope(mic, 0, 1) + 10 * tope(ori, 0, 1));
  return {
    nota, partes: [Math.round(45 * tope(nut, 0, 1)), Math.round(35 * pro), Math.round(10 * tope(mic, 0, 1)), Math.round(10 * tope(ori, 0, 1))],
    mas: [...new Set(mas)].slice(0, 4), menos: [...new Set(menos)].slice(0, 3),
    datos: ok && !entero ? 'completos' : entero || FRESCO(a) || simple ? 'estimados' : 'parciales', origen
  };
}

const productos = {}, porAlimento = {}, avisos = [];
for (const [k, a] of Object.entries(ALIMENTOS)) {
  const lista = [];
  if (a.temp) { // fruta de temporada: la tienda online no la enseña todo el año, así que la ficha es orientativa y sin precio
    const [id] = a.ids; productos[id] = { n: a.nombre, ean: '', p: 0, g: a.pieza, t: a.pieza, l: 0, cg: 0, pz: 1, uds: 0, un: '', esc: 0, img: '', nota: 81, partes: [36, 35, 6, 4], mas: ['Fruta de temporada'], menos: [], datos: 'estimados', origen: '' };
    porAlimento[k] = [id]; continue;
  }
  for (const id of a.ids) {
    if (hechos.productos[id]) { productos[id] = hechos.productos[id]; lista.push(id); continue; }
    const m = cache['m' + id];
    if (!m?.display_name) { avisos.push(`${k}: ${id} no disponible`); continue; }
    const pi = m.price_instructions, precio = precioDe[id] ?? +pi.unit_price;
    let g = pi.drained_weight || pi.unit_size;
    if (!g && +pi.reference_price && ['kg', 'L', 'l'].includes(pi.reference_format)) g = precio / +pi.reference_price;
    if (pi.size_format === 'ud') g = a.ud ? pi.unit_size * a.ud : { 69122: 300, 69121: 600, 69581: 400, 69139: 300, 68233: 500, 69585: 450 }[id] || 0;
    else g = g * 1000;
    if (!g) { avisos.push(`${k}: ${id} sin tamaño`); continue; }
    const cg = /congelad/i.test(m.display_name) ? 1 : 0;
    const total = g < 1 ? +g.toFixed(1) : Math.round(g);
    if (pi.size_format !== 'ud' && !cg) g *= a.util || 1;
    if (a.ud && a.pasillo === 0 && !pi.total_units && g > a.ud * .5 && g < a.ud * 2) g = a.ud; // una pieza suelta es una pieza
    g = Math.max(1, Math.round(g));
    const val = valora(m, cache['o' + m.ean], a);
    const uds = pi.size_format === 'ud' ? pi.unit_size : pi.total_units || 0;
    productos[id] = {
      n: m.display_name.replace(/ (ultra)?congelad[oa]s?$/i, ''), ean: m.ean, p: precio, g, t: total, l: pi.size_format === 'l' ? 1 : 0, cg, pz: a.pasillo === 0 && (a.ud === g || m.packaging === 'Pieza') ? 1 : 0, uds, un: pi.unit_name || '',
      esc: pi.drained_weight ? 1 : 0, img: (m.thumbnail || '').split('?')[0], ...val
    };
    lista.push(id);
  }
  lista.sort((x, y) => (a.pasillo === 7 ? 0 : productos[x].cg - productos[y].cg) || productos[y].nota - productos[x].nota || productos[x].p / productos[x].g - productos[y].p / productos[y].g);
  if (!lista.length && !a.temp) avisos.push(`${k}: SIN PRODUCTOS`);
  porAlimento[k] = lista;
}
writeFileSync(new URL('../datos/catalogo.json', import.meta.url), JSON.stringify({ fecha: hechos.fecha || new Date().toISOString().slice(0, 10), porAlimento, productos }));
for (const [k, l] of Object.entries(porAlimento)) console.log(k.padEnd(13), l.map(i => `${productos[i].nota}${{ completos: '', estimados: '~', parciales: '?' }[productos[i].datos]} ${productos[i].n} ${productos[i].g}g ${productos[i].p}€`).join(' | '));
console.log(avisos.join('\n'));
