// Pone al día los precios de datos/catalogo.json y datos/tienda.json. No cambia nada más: ni productos, ni notas.
// Lo lanza cada semana .github/workflows/precios.yml. A mano: node dieta/herramientas/precios.mjs (con PRUEBA=1 solo dice qué cambiaría).
// Pregunta a la tienda por defecto de Mercadona, sin código de zona. Casi todo cuesta igual en toda España; lo que no, está en
// precios-zona.json con su precio en la tienda por defecto, y aquí solo se aplica lo que sube o baja.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';

const pide = url => new Promise(ok => execFile('curl', ['-sS', '-m', '20', '--retry', '3', '--retry-delay', '2', url], { maxBuffer: 1e8 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok(null); } }));
const pausa = ms => new Promise(ok => setTimeout(ok, ms)), api = x => `https://tienda.mercadona.es/api/${x}?lang=es`;
const ruta = f => new URL(`../datos/${f}.json`, import.meta.url), lee = f => JSON.parse(readFileSync(ruta(f)));

// Los precios que llegan de la tienda, puestos en los dos archivos. Devuelve cuántos ha encontrado y cuáles han cambiado
export function poner(cat, tienda, precios, fecha, zona = {}) {
  const cambian = [], raros = []; let vistos = 0, total = 0;
  const mira = (id, n, antes, pon) => {
    total++; const alli = precios[id]; if (!(alli > 0)) return; vistos++;
    const p = zona[id] ? Math.round(antes * alli / zona[id] * 100) / 100 : alli;
    if (zona[id] ? alli === zona[id] : p === antes) return;
    if (antes > 0 && (p > antes * 3 || p < antes / 3)) return raros.push(`${n}: ${antes} → ${p}`); // seguramente ha cambiado el envase: ese precio no vale para el de la ficha
    if (zona[id]) zona[id] = alli;
    cambian.push(`${n}: ${antes} → ${p}`); pon(p);
  };
  for (const [id, x] of Object.entries(cat.productos)) if (x.ean) mira(id, x.n, x.p, p => { x.p = p; });
  for (const x of tienda.p) if (x.length > 4) mira(x[0], x[2], x[4], p => { x[4] = p; });
  cat.precios = tienda.precios = fecha;
  return { vistos, total, cambian, raros };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cats = await pide(api('categories/')), ids = (cats?.results || []).flatMap(g => g.categories.map(c => c.id)), precios = {};
  if (!ids.length) { console.error('Mercadona no responde: los precios se quedan como estaban.'); process.exit(1); }
  for (let i = 0; i < ids.length; i += 3) {
    for (const r of await Promise.all(ids.slice(i, i + 3).map(id => pide(api(`categories/${id}/`))))) for (const c of r?.categories || []) for (const p of c.products) precios[p.id] = +p.price_instructions.unit_price;
    await pausa(300);
  }
  const cat = lee('catalogo'), tienda = lee('tienda'), dz = new URL('./precios-zona.json', import.meta.url);
  if (!existsSync(dz)) { // la primera vez se apunta en qué se diferencia esta zona
    const z = {}; for (const [id, p] of [...Object.entries(cat.productos).map(([id, x]) => [id, x.p]), ...tienda.p.filter(x => x.length > 4).map(x => [x[0], x[4]])]) if (p > 0 && precios[id] > 0 && precios[id] !== p) z[id] = precios[id];
    writeFileSync(dz, JSON.stringify(z)); console.log('Diferencias de zona apuntadas:', Object.keys(z).length);
  }
  const zona = JSON.parse(readFileSync(dz)), r = poner(cat, tienda, precios, new Date().toISOString().slice(0, 10), zona);
  console.log(`${r.vistos} de ${r.total} productos encontrados, ${r.cambian.length} cambian de precio`); console.log(r.cambian.slice(0, 40).join('\n')); if (r.raros.length) console.log('Sin tocar, cambio demasiado grande:\n' + r.raros.join('\n'));
  if (r.vistos < r.total * .7) { console.error('Han llegado muy pocos productos: no se guarda nada.'); process.exit(1); }
  if (!process.env.PRUEBA) { writeFileSync(ruta('catalogo'), JSON.stringify(cat)); writeFileSync(ruta('tienda'), JSON.stringify(tienda)); writeFileSync(dz, JSON.stringify(zona)); }
}
