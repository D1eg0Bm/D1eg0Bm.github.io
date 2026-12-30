// Genera datos/tienda.json: toda la comida y bebida de Mercadona, para añadir o cambiar productos en la lista.
// Uso: MERCADONA_ALMACEN=<código> CACHE=<carpeta> node dieta/herramientas/tienda.mjs
// Va despacio a propósito y guarda lo descargado en CACHE: si se corta, sigue donde estaba.
import { execFile } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const wh = process.env.MERCADONA_ALMACEN, D = process.env.CACHE;
if (!wh || !D) { console.error('Faltan MERCADONA_ALMACEN o CACHE'); process.exit(1); }
const GRUPOS = [1, 3, 2, 4, 6, 11, 5, 7, 13, 14, 12, 15, 9, 8, 16, 17, 10, 18, 19, 24], FUERA = [71, 217, 218, 219]; // velas, pañales, higiene y biberones no son comida
const pide = url => new Promise(r => execFile('curl', ['-sS', '-m', '20', '--retry', '2', url], { maxBuffer: 1e8 }, (e, out) => { try { r(JSON.parse(out)); } catch { r(null); } }));
const lee = f => existsSync(`${D}/${f}`) ? JSON.parse(readFileSync(`${D}/${f}`)) : null, pausa = ms => new Promise(r => setTimeout(r, ms));
const api = x => `https://tienda.mercadona.es/api/${x}?lang=es&wh=${wh}`;

const cats = lee('cats.json') || await pide(api('categories/')); writeFileSync(`${D}/cats.json`, JSON.stringify(cats));
const grupos = GRUPOS.map(i => cats.results.find(g => g.id === i)).map(g => ({ n: g.name, subs: g.categories.filter(x => !FUERA.includes(x.id)) }));
const listas = lee('listas.json') || {}, subs = grupos.flatMap(g => g.subs);
for (const { id } of subs) if (!listas[id]) { const r = await pide(api(`categories/${id}/`)); if (r?.categories) listas[id] = r; await pausa(300); }
writeFileSync(`${D}/listas.json`, JSON.stringify(listas));
const eans = lee('ean.json') || {}, faltan = [...new Set(subs.flatMap(s => (listas[s.id]?.categories || []).flatMap(c => c.products.map(p => p.id))))].filter(id => !eans[id]);
for (let i = 0; i < faltan.length; i += 4) {
  await Promise.all(faltan.slice(i, i + 4).map(async id => { const r = await pide(api(`products/${id}/`)); if (r?.ean) eans[id] = r.ean; }));
  if (i % 100 === 0) writeFileSync(`${D}/ean.json`, JSON.stringify(eans));
  await pausa(500);
}
writeFileSync(`${D}/ean.json`, JSON.stringify(eans));

// Algún código llega sin su último dígito (el de control), y los americanos sin el cero inicial. Lo que no cuadre se deja en blanco
const control = d => (10 - [...d].reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10, cuadra = x => /^(\d{8}|\d{13})$/.test(x) && control(x.slice(0, -1)) === +x.at(-1);
const codigo = x => cuadra(x) ? x : cuadra('0' + x) ? '0' + x : /^84\d{10}$/.test(x) ? x + control(x) : '';
const cat = JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url)));
const un = [], secciones = [], p = [], ya = new Set(), sin = [];
const indice = (xs, x) => { const i = xs.indexOf(x); return i < 0 ? xs.push(x) - 1 : i; };
grupos.forEach((g, gi) => g.subs.forEach((s, si) => (listas[s.id]?.categories || []).forEach(c => {
  const sec = secciones.push([gi, si, c.name]) - 1;
  for (const m of c.products) {
    if (ya.has(m.id) || !m.published) continue; ya.add(m.id);
    if (cat.productos[m.id]) { p.push([m.id, sec]); continue; } // estos ya tienen ficha completa en catalogo.json
    const i = m.price_instructions, ud = i.size_format === 'ud', g = i.drained_weight || i.unit_size || 0;
    const uds = ud ? (i.total_units > 1 ? i.total_units : i.unit_size) : i.total_units || 0, unidad = /^Huevos/.test(m.display_name) ? 'huevos' : i.unit_name || (uds > 1 ? 'ud.' : '');
    const img = /\/images\/([^?]+)/.exec(m.thumbnail || '')?.[1] || '';
    const ean = codigo(eans[m.id] || ''); if (!ean) sin.push(m.id);
    p.push([m.id, sec, m.display_name.replace(/ (ultra)?congelad[oa]s?$/i, ''), ean, +i.unit_price, ud ? 0 : g < .01 ? +(g * 1000).toFixed(1) : Math.round(g * 1000), uds, indice(un, unidad), (i.size_format === 'l' ? 1 : 0) + (/congelad/i.test(m.display_name) ? 2 : 0) + (m.packaging === 'Pieza' ? 4 : 0) + (i.drained_weight ? 8 : 0), img.replace(/\.jpg$/, '')]);
  }
})));
writeFileSync(new URL('../datos/tienda.json', import.meta.url), JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), grupos: grupos.map(g => [g.n, g.subs.map(s => s.name)]), secciones, un, p }));
console.log('productos', p.length, 'con ficha completa', p.filter(x => x.length === 2).length, 'sin código', sin.length, 'raros', p.filter(x => x.length > 2 && (!x[2] || !(x[4] > 0) || (!x[5] && !x[6]) || !x[9])).map(x => x.slice(0, 7).join(' ')));
