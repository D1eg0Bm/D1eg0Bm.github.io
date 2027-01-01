// El diario de lo comido y sus cuentas, sin interfaz.
// Cada persona guarda lo suyo en diario['AAAA-MM-DD']:
//   D, C, M, N   { q: parte de la ración del menú que se ha comido (1 = toda), c: 1 si ya está comida }
//   x            { clave: { m: momento, t: texto, n: [kcal, proteína, hidratos, grasa], q: raciones, u: qué es una ración, k y g si es un alimento por peso, h: cuándo } }
//   no           1 si ese día falta algo por apuntar
import * as M from './motor.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { RECETAS, POR_ID } from './datos/recetas.js';
import { FUERA } from './datos/fuera.js';
import { mideGasto } from './nutricion.js';
const limita = (x, a, b) => Math.max(a, Math.min(b, x)), num = (x, a, b, d) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b ? x : d; };
const F = /^\d{4}-\d\d-\d\d$/;
export const GUARDA = 70; // días de diario que se conservan

export function limpiaDiario(o) {
  const out = {};
  for (const [f, d] of Object.entries(o && typeof o === 'object' ? o : {})) {
    if (!F.test(f) || !d || typeof d !== 'object') continue; const y = {};
    for (const m of M.MOMENTOS) if (d[m] && typeof d[m] === 'object') { const q = num(d[m].q, 0, 3, 1), z = { ...(q !== 1 ? { q } : {}), ...(d[m].c ? { c: 1 } : {}) }; if (Object.keys(z).length) y[m] = z; }
    const xs = Object.entries(d.x || {}).filter(([u, x]) => /^[a-z0-9]{2,12}$/.test(u) && M.MOMENTOS.includes(x?.m) && Array.isArray(x.n) && x.n.length === 4 && x.n.every(v => num(v, 0, 1e4, -1) >= 0)).slice(0, 60)
      .map(([u, x]) => [u, { m: x.m, t: String(x.t ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Sin nombre', n: x.n.map(Number), q: num(x.q, .001, 100, 1), ...(typeof x.u === 'string' && x.u ? { u: x.u.slice(0, 40) } : {}), ...(typeof x.k === 'string' && Object.hasOwn(ALIMENTOS, x.k) ? { k: x.k } : {}), ...(typeof x.r === 'string' && Object.hasOwn(POR_ID, x.r) ? { r: x.r } : {}), h: num(x.h, 0, 1e14, 0) }]);
    if (xs.length) y.x = Object.fromEntries(xs);
    if (d.no) y.no = 1;
    if (Object.keys(y).length) out[f] = y;
  }
  return out;
}
const CERO = () => [0, 0, 0, 0];
const mas = (a, b, q = 1) => a.map((v, i) => v + b[i] * q);
export const suma = x => x.n.map(v => v * x.q);

// Todo lo de un día: qué toca, qué se ha comido, qué queda por comer y qué se ha apuntado aparte
export function cuenta(e, q, f, hoy) {
  const l = M.lunesDe(f), sem = e.semanas[l], i = M.entre(l, f), d = q.diario?.[f] || {}, xs = Object.entries(d.x || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => a.h - b.h);
  const menu = sem ? M.macros(e, sem, q, i).comidas : M.MOMENTOS.map(m => ({ m, h: null, n: null }));
  const o = M.topeDia(sem, M.deEntonces(q, f), i), meta = { kcal: o.kcal, prot: o.prot, hid: o.hid, grasa: o.grasa };
  const t = { comido: CERO(), queda: CERO() };
  const comidas = menu.map(({ m, h, n }) => {
    const z = d[m] || {}, parte = z.q ?? 1, cap = !!n && M.esCapricho(h), hecho = !!n && (h.hecho || z.c || f < hoy) ? true : false, extra = xs.filter(x => x.m === m);
    if (n) { if (hecho) t.comido = mas(t.comido, n, parte); else t.queda = mas(t.queda, n, parte); }
    for (const x of extra) t.comido = mas(t.comido, x.n, x.q);
    return { m, h: n ? h : null, fuera: !n && !!h, n: n && n.slice(0, 4), parte, hecho, cap, xs: extra, nada: !n && !!z.c };
  });
  // Está completo si se sabe qué se ha comido en el desayuno, la comida y la cena
  const ok = !d.no && comidas.every(c => c.m === 'M' || c.n || c.xs.length || c.nada);
  return { f, comidas, meta, ...t, cede: o.cede, sube: o.sube, sobra: o.sobra, no: !!d.no, pausa: M.enPausa(e, f), ok, faltan: comidas.filter(c => c.m !== 'M' && !c.n && !c.xs.length && !c.nada).map(c => c.m) };
}
// Si con lo que queda del menú uno se pasa, qué parte de cada plato hay que servirse para no pasarse. Los caprichos no se tocan
export function reajuste(c) {
  const quedan = c.comidas.filter(x => x.n && !x.cap && !x.hecho); if (!quedan.length) return null;
  // Los caprichos salen enteros y lo que no se ha podido compensar ya está contado: por eso no se pide recortar más
  const golosa = c.comidas.reduce((t, x) => t + (x.cap && !x.hecho ? x.n[0] * x.parte : 0), 0), entero = quedan.reduce((t, x) => t + x.n[0], 0), cabe = c.meta.kcal + c.sobra - c.comido[0] - golosa, f = limita(Math.floor(cabe / entero * 20 + .2) / 20, .5, 1);
  const ahora = c.queda[0] - golosa, p = quedan[0].parte, sobra = ahora > cabe * 1.01;
  // Si ya cabe todo, solo se avisa cuando se había recortado y ahora se puede comer más
  if (sobra ? quedan.every(x => x.parte <= f) : !(p < 1 && p >= .5 && quedan.every(x => x.parte === p) && f >= p + .1)) return null;
  return { f, ms: quedan.map(x => x.m), pasa: Math.max(0, ahora - cabe), queda: entero * f - cabe };
}
const dia = (q, f) => (q.diario ??= {})[f] ??= {};
const limpiaDia = (q, f) => { const d = q.diario[f]; for (const m of M.MOMENTOS) if (d[m] && !Object.keys(d[m]).length) delete d[m]; if (d.x && !Object.keys(d.x).length) delete d.x; if (!Object.keys(d).length) delete q.diario[f]; };
export function ponParte(q, f, m, { q: parte, c }) {
  const z = dia(q, f)[m] ??= {};
  if (parte !== undefined) { if (parte === 1) delete z.q; else z.q = parte; }
  if (c !== undefined) { if (c) z.c = 1; else delete z.c; }
  limpiaDia(q, f);
}
export function apunta(q, f, x, u = M.idNueva()) {
  (dia(q, f).x ??= {})[u] = { h: Date.now(), q: 1, ...x };
  const viejo = M.sumaDias(M.iso(new Date()), -GUARDA); for (const k of Object.keys(q.diario)) if (k < viejo) delete q.diario[k];
  return u;
}
export function quita(q, f, u) { const d = q.diario?.[f]; if (!d?.x?.[u]) return; delete d.x[u]; limpiaDia(q, f); }
export function falta(q, f, si) { const d = dia(q, f); if (si) d.no = 1; else delete d.no; limpiaDia(q, f); }

// Los días que ya han pasado, para medir el gasto
export const diasComidos = (e, q, hoy, n = 28) => Array.from({ length: n }, (_, i) => { const c = cuenta(e, q, M.sumaDias(hoy, i - n), hoy); return { f: c.f, kcal: c.comido[0], ok: c.ok, c }; });
export const revision = (e, q, hoy, pasos = 0) => mideGasto(q.perfil, diasComidos(e, q, hoy), hoy, pasos);

// ——— Buscar qué se ha comido
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VACIAS = new Set(['de', 'del', 'la', 'el', 'con', 'en', 'y', 'o', 'a', 'al', 'los', 'las', 'un', 'una']);
const palabras = s => llano(s).split(/[^a-z0-9]+/).filter(w => w && !VACIAS.has(w)).map(w => w.length > 3 ? w.replace(/([^aeiou])es$|([aeiou])s$/, '$1$2') : w);
const alimento = k => { const a = ALIMENTOS[k]; return { t: a.nombre, k, n: a.n.slice(0, 4), por: 100, ud: a.ud || 0, ml: !!a.ml }; };
let indice = null;
const INDICE = () => indice ??= [
  ...FUERA.map(x => ({ c: { t: x.nombre, u: x.racion, n: x.n, q: 1 }, txt: ' ' + palabras(`${x.nombre} ${x.mas}`).join(' '), o: 0 })),
  ...Object.keys(ALIMENTOS).filter(k => ALIMENTOS[k].n?.[0] > 0).map(k => ({ c: alimento(k), txt: ' ' + palabras(ALIMENTOS[k].nombre).join(' '), o: 1 })),
  ...RECETAS.map(r => ({ r, txt: ' ' + palabras(r.nombre).join(' '), o: 2 }))
];
// Una receta de la app comida en otro sitio: la ración de cada uno
const plato = (q, r) => { const m = r.m[0]; return { t: r.nombre, r: r.id, u: '1 ración', n: M.nutre(M.raciones(r, M.objetivoHueco(q.perfil, 0, m), {}, null)).slice(0, 4).map(Math.round), q: 1 }; };
export function busca(q, texto, max = 40) {
  const ps = palabras(texto); if (!ps.length) return [];
  const xs = INDICE().filter(x => ps.every(p => x.txt.includes(' ' + p))).sort((a, b) => b.txt.startsWith(' ' + ps[0]) - a.txt.startsWith(' ' + ps[0]) || a.txt.split(' ').length - b.txt.split(' ').length || a.o - b.o);
  const suyos = habituales(q, 60).filter(x => { const t = ' ' + palabras(x.t).join(' '); return ps.every(p => t.includes(' ' + p)); });
  return [...suyos, ...xs.map(x => x.c || plato(q, x.r)).filter(c => !suyos.some(s => mismo(s, c)))].slice(0, max);
}
export const mismo = (a, b) => a.t === b.t && (a.u || '') === (b.u || '') && (a.k || '') === (b.k || '');
// Lo que uno apunta a menudo, con la cantidad de la última vez
export function habituales(q, max = 8) {
  const g = []; for (const d of Object.values(q.diario || {})) for (const x of Object.values(d.x || {})) { const y = g.find(z => mismo(z, x)); if (!y) g.push({ ...x, v: 1 }); else { const v = y.v + 1; Object.assign(y, x.h > y.h ? x : {}, { v }); } }
  return g.sort((a, b) => b.v - a.v || b.h - a.h).slice(0, max).map(({ v, m, h, ...x }) => x.k ? { ...alimento(x.k), g: Math.round(x.q * 100) } : { ...x, suyo: 1 });
}
