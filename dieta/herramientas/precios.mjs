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

// Lo que deja de estar. «faltan» apunta desde cuándo no aparece. Pasa a «fuera», y la app avisa, cuando falta dos semanas seguidas. Si vuelve, se quita de los dos.
export function ausentes(faltan, fuera, ids, hay, fecha) {
  const nuevos = [];
  for (const id of ids) {
    if (hay.has(id)) { delete faltan[id]; delete fuera[id]; }
    else if (!faltan[id]) faltan[id] = fecha;
    else if (!fuera[id] && Date.parse(fecha) - Date.parse(faltan[id]) >= 6 * 864e5) { fuera[id] = fecha; nuevos.push(id); }
  }
  return nuevos;
}
// Muchos productos solo se venden en algunas zonas. Antes de dar uno por perdido se busca en varias ciudades grandes; si alguna no responde, se da por bueno
const ZONAS = ['mad1', 'bcn1', 'svq1', 'alc1'];
const estado = (id, z) => new Promise(ok => execFile('curl', ['-sS', '-m', '15', '--retry', '2', '-o', '/dev/null', '-w', '%{http_code}', `https://tienda.mercadona.es/api/products/${id}/?lang=es&wh=${z}`], (e, out = '') => ok(out.trim())));
const enAlguna = async id => { for (const z of ZONAS) if (await estado(id, z) !== '404') return true; return false; };

if (import.meta.url === `file://${process.argv[1]}`) {
  const cats = await pide(api('categories/')), ids = (cats?.results || []).flatMap(g => g.categories.map(c => c.id)), precios = {}; let fallos = 0;
  if (!ids.length) { console.error('Mercadona no responde: los precios se quedan como estaban.'); process.exit(1); }
  for (let i = 0; i < ids.length; i += 3) {
    for (const r of await Promise.all(ids.slice(i, i + 3).map(id => pide(api(`categories/${id}/`))))) { if (!r?.categories) fallos++; for (const c of r?.categories || []) for (const p of c.products) precios[p.id] = +p.price_instructions.unit_price; }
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
  const df = new URL('./faltan.json', import.meta.url), fecha = cat.precios, todos = [...Object.entries(cat.productos).filter(([, x]) => x.ean).map(([id]) => id), ...tienda.p.filter(x => x.length > 4).map(x => x[0])];
  const faltan = existsSync(df) ? JSON.parse(readFileSync(df)) : {}, hay = new Set(Object.keys(precios)), dudas = todos.filter(id => !hay.has(id));
  tienda.fuera ??= {};
  if (fallos) console.log(`${fallos} pasillos no han respondido: esta semana no se mira qué falta`); // faltarían productos que sí están
  else {
    for (let i = 0; i < dudas.length; i += 4) { await Promise.all(dudas.slice(i, i + 4).map(async id => { if (await enAlguna(id)) hay.add(id); })); await pausa(100); }
    const xs = ausentes(faltan, tienda.fuera, todos, hay, fecha); console.log(`${dudas.length} no están en la tienda por defecto, ${Object.keys(faltan).length} en ninguna, ${Object.keys(tienda.fuera).length} fuera de la tienda online, ${xs.length} nuevos`);
  }
  if (!process.env.PRUEBA) { writeFileSync(df, JSON.stringify(faltan)); writeFileSync(ruta('catalogo'), JSON.stringify(cat)); writeFileSync(ruta('tienda'), JSON.stringify(tienda)); writeFileSync(dz, JSON.stringify(zona)); }
}
