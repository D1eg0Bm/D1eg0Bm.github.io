// Lo que se queda en este móvil y no se comparte con la familia: medidas, fotos, pasos, ciclo, historial de días y cómo quiere cada uno su panel.
// Los datos van en localStorage y las fotos, que pesan más, en IndexedDB.
const CLAVE = 'mydiet.progreso', F = /^\d{4}-\d\d-\d\d$/, ID = /^[a-z0-9]{2,12}$/;
const num = (x, a, b) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b; };
const porFecha = (o, f, max = 1200) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => F.test(k) && f(v)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-max));
// [clave, nombre, con un lado]
export const MEDIDAS = [['cuello', 'Cuello'], ['hombros', 'Hombros'], ['pecho', 'Pecho'], ['bajopecho', 'Bajo el pecho'], ['cintura', 'Cintura'], ['abdomen', 'Abdomen, en el ombligo'], ['cadera', 'Cadera'],
  ...[['brazo', 'Brazo'], ['brazot', 'Brazo en tensión'], ['antebrazo', 'Antebrazo'], ['muneca', 'Muñeca'], ['muslo', 'Muslo'], ['muslom', 'Medio muslo'], ['gemelo', 'Gemelo'], ['tobillo', 'Tobillo']].flatMap(([k, n]) => [[k + 'i', `${n} izquierdo`], [k + 'd', `${n} derecho`]]), ['grasa', 'Grasa corporal']].map(([k, n]) => [k, k.startsWith('muneca') ? n.replace(/o$/, 'a') : n]);
export const NOMBRE_MEDIDA = Object.fromEntries(MEDIDAS), unidadDe = k => k === 'grasa' ? '%' : 'cm';
export const MEDIDAS0 = ['cuello', 'pecho', 'cintura', 'abdomen', 'cadera', 'brazod', 'muslod'];

export function limpiaPrivado(o) {
  const out = {};
  for (const [id, x] of Object.entries(o && typeof o === 'object' ? o : {})) {
    if (!ID.test(id) || !x || typeof x !== 'object') continue; const v = x.ver || {}, y = {};
    const dias = porFecha(x.dias, d => Array.isArray(d) && d.length === 6 && d.every(n => num(n, 0, 2e4))), pasos = porFecha(x.pasos, n => num(n, 0, 2e5)), regla = porFecha(x.regla, n => n === 1);
    const med = porFecha(Object.fromEntries(Object.entries(x.med || {}).map(([f, m]) => [f, Object.fromEntries(Object.entries(m || {}).filter(([k, n]) => Object.hasOwn(NOMBRE_MEDIDA, k) && num(n, 2, 300)).map(([k, n]) => [k, Number(n)]))])), m => Object.keys(m).length > 0);
    for (const [k, z] of Object.entries({ dias, pasos, regla, med })) if (Object.keys(z).length) y[k] = z;
    const claves = (xs, max) => Array.isArray(xs) ? [...new Set(xs.filter(k => typeof k === 'string' && /^[a-z0-9]{1,14}$/.test(k)))].slice(0, max) : null;
    const micro = Object.fromEntries(Object.entries(v.micro || {}).filter(([k, m]) => /^[a-z0-9]{1,8}$/.test(k) && Array.isArray(m) && m.length === 3 && m.every(n => num(n, 0, 1e5))).map(([k, m]) => [k, m.map(Number)]));
    const ver = { ...Object.fromEntries([['orden', 20], ['ocultas', 20], ['fijos', 8], ['medidas', 24]].map(([k, n]) => [k, claves(v[k], n)]).filter(([, z]) => z)), ...(Object.keys(micro).length ? { micro } : {}), ...(v.ciclo ? { ciclo: 1 } : {}), ...(v.queda ? { queda: 1 } : {}) };
    if (Object.keys(ver).length) y.ver = ver;
    if (Object.keys(y).length) out[id] = y;
  }
  return out;
}
let datos = (() => { try { return limpiaPrivado(JSON.parse(localStorage.getItem(CLAVE))); } catch { return {}; } })();
export const todo = () => datos;
export const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; } catch { return false; } };
export const pon = o => { datos = limpiaPrivado(o); guarda(); };
export const de = id => { const x = datos[id] ??= {}; for (const k of ['dias', 'pasos', 'regla', 'med', 'ver']) x[k] ??= {}; return x; };

// ——— Fotos: una de frente, una de lado y una de espaldas al día. La clave es «persona|fecha|vista»
export const VISTAS = [['frente', 'De frente'], ['lado', 'De lado'], ['espalda', 'De espaldas']];
let bd = null;
const abre = () => bd ??= new Promise((ok, mal) => { const r = indexedDB.open('mydiet-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; mal(r.error); }; });
const pide = async (modo, f) => { const d = await abre(); return new Promise((ok, mal) => { const t = d.transaction('fotos', modo), r = f(t.objectStore('fotos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
// Se guardan los bytes y no el Blob: Safari a veces pierde los Blob guardados
export const ponFoto = async (id, f, v, blob) => { const b = await blob.arrayBuffer(); return pide('readwrite', s => s.put({ b, t: blob.type }, `${id}|${f}|${v}`)); };
export const leeFoto = async (id, f, v) => { const x = await pide('readonly', s => s.get(`${id}|${f}|${v}`)); return x ? new Blob([x.b], { type: x.t }) : null; };
export const quitaFoto = (id, f, v) => pide('readwrite', s => s.delete(`${id}|${f}|${v}`));
export const fotosDe = async id => (await pide('readonly', s => s.getAllKeys())).filter(k => k.startsWith(id + '|')).map(k => { const [, f, v] = k.split('|'); return { f, v }; }).sort((a, b) => a.f < b.f ? 1 : -1);
export const borraTodo = async () => { datos = {}; try { localStorage.removeItem(CLAVE); await pide('readwrite', s => s.clear()); } catch {} };
// Al quitar a alguien, lo suyo se apunta y se borra un poco después, por si se deshace o se cierra la app antes
const BORRAR = 'mydiet.quitados', quitados = () => { try { const xs = JSON.parse(localStorage.getItem(BORRAR)); return Array.isArray(xs) ? xs.filter(x => ID.test(x)) : []; } catch { return []; } };
export const porBorrar = id => { try { localStorage.setItem(BORRAR, JSON.stringify([...new Set([...quitados(), id])])); } catch {} };
export async function borraQuitados(sigue) {
  const xs = quitados(); if (!xs.length) return; try { localStorage.removeItem(BORRAR); } catch {}
  for (const id of xs) if (!sigue(id)) { delete datos[id]; guarda(); try { for (const { f, v } of await fotosDe(id)) await quitaFoto(id, f, v); } catch {} }
}
// Quien entra en una familia puede cambiar de clave: sus datos van con él
export async function mueve(a, b) { if (a === b) return; if (datos[a]) { datos[b] = datos[a]; delete datos[a]; guarda(); } try { for (const { f, v } of await fotosDe(a)) { await ponFoto(b, f, v, await leeFoto(a, f, v)); await quitaFoto(a, f, v); } } catch {} }
