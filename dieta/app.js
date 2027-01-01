import * as M from './motor.js';
import { ALIMENTOS, PASILLOS } from './datos/alimentos.js';
import { POR_ID, ESTILOS } from './datos/recetas.js';
import { FOTOS } from './datos/fotos.js';
import { capasDe } from './cambios.js';
import { SINTIENDA, marca, esc, eur, minus, formato, foto, fotoPlato, codigo, ico, aviso, recolocaAviso, sitio, repinta, compartir, cuantoExtra, fotoExtra, abreCatalogo } from './comun.js';
import { creaTienda } from './tienda.js';
import { creaProbar, sinMarcar, marcados } from './probar.js';
import { creaNube, canon } from './nube.js';
import { creaContador, DIETAS, PROT, comeAsi, pideMacros, ponGramos, textoRitmo, mandoRitmo, mueveRitmo, cifrasDe } from './pcontador.js';
import { limpiaDiario, GUARDA } from './contador.js';
import { creaProgreso } from './pprogreso.js';
import * as V from './privado.js';
import { MINUTOS, tendencia, ritmoDe, conRitmo } from './nutricion.js';
import { nombreCorto } from './cambios.js';

const $ = (s, d = document) => d.querySelector(s), app = $('#app'), barra = $('#barra'), panel = $('#panel'), cocina = $('#cocina');
// «puchero» es el nombre antiguo: se mantiene para no perder los datos guardados
const CLAVE = 'puchero.v1';
let cat, e, pest = 'hoy', semVista = null, abierto = null, nube = null, enAlta = false, version = 0, pintado = '';

// ——— Datos guardados en este dispositivo
const lee = () => { try { return limpia(JSON.parse(localStorage.getItem(CLAVE))); } catch { return null; } };
// Al cambiar de objetivo o de datos se guarda lo que valía hasta ayer, para no cambiar las cuentas de los días pasados
const llano = p => { const { pesos, revisa, previo, ...x } = p; return canon(x); };
let perfiles = {};
const fijaPerfiles = () => { perfiles = Object.fromEntries(e.personas.map(q => [q.id, llano(q.perfil)])); };
const apuntaPerfiles = () => {
  const f = hoy(), viejo = M.sumaDias(f, -GUARDA);
  for (const q of e.personas) { const a = perfiles[q.id]; if (a && a !== llano(q.perfil) && !q.hist?.some(x => x.f === f)) q.hist = [...(q.hist || []).filter(x => x.f > viejo), { f, p: { ...JSON.parse(a), pesos: [] } }]; }
  fijaPerfiles();
};
const guarda = (sube = true) => {
  apuntaPerfiles(); M.ponPausas(e, cat, hoy());
  M.ordenar(e); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) M.sella(e, s);
  try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { aviso('No se ha podido guardar. Libera espacio en el móvil.'); }
  if (sube) nube?.sube(e);
};
// Descuenta lo comido los días que ya han pasado. En familia, cuando ya se sabe lo último que han hecho los demás
function pasaElDia() {
  const f = sube => { if (![M.ponerAlDia(e, hoy()), quitaNo().length].some(Boolean)) return; guarda(sube); if (!panel.open && !cocina.open && !enAlta && pest !== 'probar') pinta(); };
  if (nube?.activa()) nube.alDia(f); else f(true);
}
// Los platos marcados con «No» salen también de las semanas ya hechas
const quitaNo = () => Object.entries(e.semanas).flatMap(([l, s]) => l >= lunesHoy() ? M.quitaNo(e, cat, s, l === lunesHoy() ? diaHoy() : 0) : []);
const enSuSitio = xs => { const ys = [...new Set(xs.map(x => POR_ID[x[1]].nombre))]; return ys.length > 2 ? `${ys.length} platos nuevos en su lugar` : `En su lugar, ${ys.map(minus).join(' y ')}`; };
const marcaPlato = (id, v) => cambia(() => { M.marcar(yo(), id, v); return v < 0 ? quitaNo() : []; }, xs => v < 0 ? `No volverá a salir${familia() ? ' cuando comas en casa' : ''}. ${xs.length ? enSuSitio(xs) : ''}`.trim() : `${POR_ID[id].nombre}: ${v > 1 ? 'saldrá más a menudo' : v ? 'seguirá saliendo' : 'sin marcar'}`);
// Si han llegado mezclados dos cambios hechos a la vez, o la semana es de una versión anterior, se recalculan las cantidades. Devuelve si ha hecho falta
function compon() {
  let algo = false;
  for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy() && (M.mezclada(e, s) || M.anticuada(s))) { M.recomponer(e, cat, s, l === lunesHoy() ? diaHoy() : 0); algo = true; }
  if (algo) { version++; guarda(false); if (!enAlta) pinta(); }
  return algo;
}
// Lo que llega de la familia: se valida igual que lo guardado
function ponRemoto(o, unir) {
  const n = limpia(o); if (!n?.personas.length) return false;
  if (canon(n) === canon(e)) return true;
  e = n; fijaPerfiles(); version++; try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch {}
  if (!enAlta && !unir) pinta();
  return true;
}
const num = (x, a, b, d) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b ? x : d; };
// Valida lo guardado, importado o recibido de la familia: solo pasan claves conocidas y valores en rango
const F = /^\d{4}-\d\d-\d\d$/, ID = /^[a-z0-9]{2,12}$/, tiene = (x, k) => x != null && Object.hasOwn(x, k);
const elige = (x, ops, d) => ops.includes(x) ? x : d;
function limpiaPerfil(p) {
  if (!p || typeof p !== 'object') return null;
  const entrenos = [0, 1, 2, 3, 4, 5, 6].map(i => p.entrenos?.[i] ? 1 : 0), sexo = elige(p.sexo, ['h', 'm', 'x'], 'x');
  if (p.simple) return { simple: elige(p.simple, ['p', 'n', 'g'], 'n'), sexo, edad: num(p.edad, 14, 100, 40), actividad: elige(p.actividad, ['poca', 'media', 'alta'], 'media'), entrenos, pesos: [], ...(tiene(DIETAS, p.dieta) ? { dieta: p.dieta } : {}), ...(tiene(PROT, p.prot) ? { prot: p.prot } : {}), ...(p.previo && typeof p.previo === 'object' ? { previo: limpiaPerfil({ ...p.previo, simple: '' }) } : {}) };
  return { sexo, edad: num(p.edad, 14, 100, 30), altura: num(p.altura, 120, 230, 170), peso: num(p.peso, 35, 250, 70), objetivo: elige(p.objetivo, ['perder', 'mantener', 'ganar', 'recomponer'], 'mantener'), actividad: elige(p.actividad, ['poca', 'media', 'alta'], 'media'), entrenos, pesos: (Array.isArray(p.pesos) ? p.pesos : []).filter(x => F.test(x?.f) && num(x.kg, 35, 250, 0)).slice(-500),
    // Lo que se pregunta para afinar: el ritmo, los entrenos, la dieta, la grasa corporal y el gasto ya medido
    ...(['suave', 'medio', 'rapido'].includes(p.ritmo) ? { ritmo: p.ritmo } : {}), ...(['fuerza', 'mixto', 'cardio'].includes(p.tipo) ? { tipo: p.tipo } : {}), ...(MINUTOS.includes(p.minutos) ? { minutos: p.minutos } : {}), ...(tiene(DIETAS, p.dieta) ? { dieta: p.dieta } : {}), ...(num(p.grasa, 3, 60, 0) ? { grasa: Number(p.grasa) } : {}),
    ...(num(p.gasto?.k, 800, 7000, 0) && F.test(p.gasto.f) ? { gasto: { k: Number(p.gasto.k), f: p.gasto.f } } : {}), ...(F.test(p.revisa) ? { revisa: p.revisa } : {}),
    // Lo que se elige en Progreso: peso al que se quiere llegar, ritmo exacto y programa
    ...(num(p.pct, .05, 1, 0) ? { pct: Number(p.pct) } : {}), ...(num(p.meta?.kg, 35, 250, 0) && num(p.meta.de, 35, 250, 0) && F.test(p.meta.f) ? { meta: { kg: Number(p.meta.kg), de: Number(p.meta.de), f: p.meta.f } } : {}),
    ...(['medias', 'manual'].includes(p.prog) ? { prog: p.prog } : {}), ...(p.mio && num(p.mio.prot, 20, 500, 0) && num(p.mio.grasa, 15, 45, 0) ? { mio: { prot: Number(p.mio.prot), grasa: Number(p.mio.grasa), ...(num(p.mio.kcal, 800, 7000, 0) ? { kcal: Number(p.mio.kcal) } : {}) } } : {}),
    ...(tiene(PROT, p.prot) ? { prot: p.prot } : {}), ...(p.suelo === 'bajo' ? { suelo: 'bajo' } : {}), ...(Array.isArray(p.rep) && p.rep.length === 7 && p.rep.every(x => num(x, -400, 400, null) !== null) ? { rep: p.rep.map(Number) } : {}) };
}
const limpiaGustos = (g, max) => Object.fromEntries(Object.keys(g || {}).filter(k => tiene(ALIMENTOS, k)).map(k => [k, num(g[k], 0, max, 2)]));
const limpiaNotas = n => Object.fromEntries(Object.keys(n || {}).filter(k => tiene(POR_ID, k)).map(k => [k, num(n[k], -3, 3, 0)]));
function limpiaPersona(x) {
  if (!x || !ID.test(x.id)) return null;
  const hist = (Array.isArray(x.hist) ? x.hist : []).filter(y => F.test(y?.f) && y.p && typeof y.p === 'object').slice(-GUARDA).map(y => ({ f: y.f, p: limpiaPerfil({ ...y.p, pesos: [] }) }));
  return { id: x.id, nombre: String(x.nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 24), perfil: limpiaPerfil(x.perfil), gustos: limpiaGustos(x.gustos, 4), notas: limpiaNotas(x.notas), fuera: Object.fromEntries(Object.keys(x.fuera || {}).filter(k => /^[0-6][CN]$/.test(k) && x.fuera[k]).map(k => [k, 1])), ...(x.diario ? { diario: limpiaDiario(x.diario) } : {}), ...(hist.length ? { hist } : {}) };
}
const ing = x => Object.fromEntries(Object.entries(x || {}).filter(([k, g]) => tiene(ALIMENTOS, k) && num(g, .1, 5000, 0)));
const marcas = (x, ok) => Object.fromEntries(Object.keys(x || {}).filter(k => ok(k) && x[k]).map(k => [k, 1]));
const limpiaHueco = (h, ids) => ({ r: tiene(POR_ID, h?.r) ? h.r : null, est: tiene(ESTILOS, h?.est) ? h.est : '', fuera: !!h?.fuera, ...(h?.fuera && h.pausa ? { pausa: 1 } : {}), no: marcas(h?.no, k => ids.includes(k)), hecho: h?.hecho ? 1 : 0, visto: h?.visto ? 1 : 0, subs: Object.fromEntries(Object.entries(h?.subs || {}).filter(([a, b]) => tiene(ALIMENTOS, a) && tiene(ALIMENTOS, b))), postre: tiene(ALIMENTOS, h?.postre) ? h.postre : null, por: Object.fromEntries(Object.entries(h?.por || {}).filter(([k]) => ids.includes(k)).map(([k, v]) => [k, ing(v)])), base: ing(h?.base), ing: ing(h?.ing) });
function limpiaSemana(l, s, ids) {
  if (!F.test(l) || !Array.isArray(s?.dias) || s.dias.length !== 7) return null;
  const c = s.compra || {}, prods = x => typeof x === 'string' && tiene(cat.productos, x);
  return {
    lunes: l, inicio: num(s.inicio, 0, 6, 0), modo: elige(s.modo, ['barata', 'normal', 'disfrutar'], 'normal'), quierePrep: !!s.quierePrep, vuelta: num(s.vuelta, 0, 1e4, 0), ...conTope(s.tope),
    dias: s.dias.map(d => Object.fromEntries(M.MOMENTOS.map(m => [m, M.compartido(m) ? limpiaHueco(d?.[m], ids) : Object.fromEntries(ids.map(id => [id, limpiaHueco(d?.[m]?.[id], ids)]))]))),
    compra: { elegidos: Object.fromEntries(Object.entries(c.elegidos || {}).filter(([k, x]) => tiene(ALIMENTOS, k) && prods(x))), nohay: Object.fromEntries(Object.entries(c.nohay || {}).filter(([k, x]) => tiene(ALIMENTOS, k) && Array.isArray(x)).map(([k, x]) => [k, x.filter(prods)])), omitidos: marcas(c.omitidos, k => tiene(ALIMENTOS, k)), marcados: marcas(c.marcados, k => tiene(ALIMENTOS, k)), veces: num(c.veces, 0, 99, 0) },
    ...(typeof s.calc === 'string' && /^[1-9][a-z0-9]{1,8}$/.test(s.calc) ? { calc: s.calc } : {}), ...(s.huella === 'x' ? { huella: 'x' } : {})
  };
}
// u: la clave de cada lote. A los de antes, que no tienen, se les pone la misma en todos los móviles
const limpiaStock = xs => (Array.isArray(xs) ? xs : []).map((l, i) => l && { ...l, u: typeof l.u === 'string' && /^[\w.-]{1,60}$/.test(l.u) ? l.u : `m${i}-${l.k}` }).filter((l, i, a) => a.findIndex(x => x?.u === l?.u) === i).filter(l => tiene(ALIMENTOS, l?.k) && num(l.g, .1, 1e5, 0) && F.test(l.cad)).map(l => ({ u: l.u, k: l.k, g: +l.g, cad: l.cad, cong: !!l.cong, ...(typeof l.id === 'string' && tiene(cat.productos, l.id) ? { id: l.id } : {}) }));
const enEuros = n => `${n.toLocaleString('es-ES')} €`;
const TOPE = [10, 2000], conTope = x => { const t = num(x, ...TOPE, 0); return t ? { tope: t } : {}; };
const limpiaUltima = u => u && typeof u === 'object' ? { ...conTope(u.tope), modo: elige(u.modo, ['barata', 'normal', 'disfrutar'], 'normal'), quierePrep: !!u.quierePrep, sel: Object.fromEntries(Object.entries(u.sel || {}).filter(([k, x]) => /^[0-6][CN]$/.test(k) && ['fuera', 'F', 'R', 'E', 'D'].includes(x))) } : null;
const limpiaPausas = xs => { const ps = (Array.isArray(xs) ? xs : []).filter(x => F.test(x?.f) && (!x.h || (F.test(x.h) && x.h > x.f))).map(x => ({ f: x.f, h: x.h || '' })).slice(-12); return ps.length ? { pausas: ps } : {}; };
const conHora = xs => xs.map((x, i) => ({ ...x, h: x.h || i + 1 })).filter((x, i, a) => a.findIndex(y => M.mismoExtra(x, y)) === i); // lo de antes, en el orden que tenía
function limpia(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.v === 1) { // antes de la familia: una sola persona
    if (!o.perfil) return null;
    const v1 = { v: 1, perfil: limpiaPerfil(o.perfil), gustos: limpiaGustos(o.gustos, 3), notas: limpiaNotas(o.notas), stock: limpiaStock(o.stock), extra: M.leerExtra(cat, o.extra), ultima: limpiaUltima(o.ultima), semanas: {} };
    for (const [l, s] of Object.entries(o.semanas || {})) { const x = limpiaSemana(l, { ...s, dias: (s?.dias || []).map(d => ({ ...d, D: { u: d?.D }, M: { u: d?.M } })) }, ['u']); if (x) v1.semanas[l] = { ...x, dias: x.dias.map(d => ({ ...d, D: d.D.u, M: d.M.u })) }; }
    return M.deUno(v1);
  }
  if (o.v !== 2) return null;
  const n = M.vacio(); n.personas = (Array.isArray(o.personas) ? o.personas : []).map(limpiaPersona).filter(p => p && p.perfil).filter((p, i, a) => a.findIndex(q => q.id === p.id) === i).slice(0, 12);
  if (!n.personas.length) return null;
  const ids = n.personas.map(p => p.id);
  for (const [l, s] of Object.entries(o.semanas || {})) { const x = limpiaSemana(l, s, ids); if (x) n.semanas[l] = x; }
  n.stock = limpiaStock(o.stock); n.otros = conHora(M.leerExtra(cat, o.otros)); n.extra = conHora(M.leerExtra(cat, o.extra)); n.ultima = limpiaUltima(o.ultima); Object.assign(n, limpiaPausas(o.pausas));
  M.ordenar(n);
  return n;
}
// Toda acción que cambia algo pasa por aquí, así cualquier cambio se puede deshacer
function cambia(fn, texto, alDeshacer) {
  const antes = JSON.stringify(e), v = version, r = fn(); guarda(); pinta();
  const t = typeof texto === 'function' ? texto(r) : texto;
  if (t) aviso(t, 'Deshacer', () => { deshaz(antes, v); alDeshacer?.(); });
  return r;
}
// Si mientras tanto ha cambiado algo otra persona, deshacer pisaría su cambio
function deshaz(antes, v) { if (v !== version) return aviso('Ya no se puede deshacer: alguien de tu familia ha cambiado algo.'); e = JSON.parse(antes); fijaPerfiles(); guarda(); pinta(); if (abierto) abierto(); }

// ——— Tiempo
const hoy = () => M.iso(new Date()), lunesHoy = () => M.lunesDe(hoy()), diaHoy = () => M.entre(lunesHoy(), hoy());
const semana = l => e.semanas[l || lunesHoy()];
const vista = () => semVista && semana(semVista) ? semVista : semana() && !(iniDe(lunesHoy()) > 6 && semana(M.sumaDias(lunesHoy(), 7))) ? lunesHoy() : Object.keys(e.semanas).filter(l => l > hoy()).sort()[0] || lunesHoy();
// Pausa: el primer día de una semana que se puede planificar (7 si está toda en pausa) y cómo se dice
const iniDe = l => { let i = l === lunesHoy() ? diaHoy() : 0; while (i < 7 && M.enPausa(e, M.sumaDias(l, i))) i++; return i; };
const pausa = () => M.pausaDe(e, hoy()), diaLargo = s => M.fecha(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const vuelta = () => { const p = pausa(), l = p?.h && M.lunesDe(p.h); return l && l <= M.sumaDias(lunesHoy(), 7) ? l : null; }; // la semana en que se vuelve, si ya se puede preparar
const botonVuelta = () => { const l = vuelta(); return !l ? '' : semana(l) && iniDe(l) < 7 && M.activos(semana(l)).length ? `<button type="button" class="b" data-a="versem" data-l="${l}">Ver la semana</button>` : `<button type="button" class="b" data-a="planificar" data-l="${l}">Planificar la vuelta</button>`; };
const dm = s => M.fecha(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const dc = s => M.fecha(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const GRANDE = "(min-width: 480px) 620px, 145vw";
const PROP = (r, subs) => M.ingredientes(r, subs).map(i => i.k);
const dibuja = (h, sizes) => { const r = POR_ID[h.r]; return fotoPlato(h.r, PROP(r, h.subs), fi, sizes, capasDe(r, h.subs)); };
const deAlt = a => ({ r: a.r.id, subs: a.subs });
const MINI = '200px';
const conFoto = h => FOTOS.has(h.r) ? dibuja(h, GRANDE) : '';
// Foto del producto que se compra para un alimento
const fi = (k, tam) => foto(cat.productos[semana(vista())?.compra.elegidos[k] || cat.porAlimento[k][0]], k, tam);
// Desayuno y merienda son de cada uno: llevan de quién son (por defecto, de quien usa este móvil)
const juega = (dia, m, p) => `data-dia="${dia}" data-m="${m}"${M.compartido(m) ? '' : ` data-p="${p || yo().id}"`}`;

// ——— Familia
const YO = 'mydiet.yo'; // quién usa este móvil: no se comparte
let yoId = (() => { try { return localStorage.getItem(YO) || ''; } catch { return ''; } })();
const ponYo = id => { yoId = id; try { localStorage.setItem(YO, id); } catch {} };
const yo = () => M.personaDe(e, yoId) || e.personas[0];
const familia = () => e.personas.length > 1;
const persona = id => M.personaDe(e, id);
const nombre = p => p.nombre || (p.id === yo().id ? 'Tú' : 'Sin nombre');
// La primera letra, o el emoji entero si el nombre empieza por uno
const primera = t => 'Segmenter' in Intl ? [...new Intl.Segmenter('es').segment(t)][0].segment : [...t][0];
const inicial = p => primera((p.nombre || (p.id === yo().id ? 'Tú' : '?')).trim()).toUpperCase();
const junta = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
const H = (d, m, p) => M.compartido(m) ? d[m] : d[m][p || yo().id];
const meToca = (h, m) => !h.fuera && (!M.compartido(m) || !h.no?.[yo().id]);
// Quién come, dicho corto: «para 4», «sin Lucía», «solo tú»
const quien1 = q => q.id === yo().id ? 'ti' : nombre(q);
function quienes(h, m, todos = true) {
  if (!familia() || !M.compartido(m) || h.fuera) return '';
  const g = M.comen(e, h, m), sin = e.personas.filter(q => !g.includes(q));
  if (!sin.length) return todos ? `para ${g.length}` : '';
  if (g.length === 1 && g[0].id === yo().id) return 'solo tú';
  return sin.length <= g.length ? `sin ${junta(sin.map(quien1))}` : `solo ${junta(g.map(nombre))}`;
}

// ——— Pantallas
const PEST = [['hoy', 'Hoy'], ['semana', 'Semana'], ['lista', 'Lista'], ['despensa', 'Despensa'], ['progreso', 'Progreso'], ['perfil', 'Perfil']];
function pinta() {
  barra.hidden = !e?.personas.length || pest === 'probar';
  if (!e?.personas.length) return;
  if (!barra.firstChild) barra.innerHTML = PEST.map(([k, n]) => `<button type="button" data-pest="${k}">${ico(k)}${n}</button>`).join('');
  for (const b of barra.children) if (b.dataset.pest === (pest === 'contador' ? 'hoy' : pest)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  pintado = hoy();
  if (pest === 'probar') { probar.pinta(); document.title = '¿Qué te gusta? | MyDiet'; return; }
  if (pest === 'contador') { repinta(app, contador.vista()); document.title = 'Contador | MyDiet'; return; }
  repinta(app, { hoy: vHoy, semana: vSemana, lista: vLista, despensa: vDespensa, progreso: progreso.vista, perfil: vPerfil }[pest]());
  document.title = `${pest === 'progreso' && progreso.titulo() || PEST.find(p => p[0] === pest)[1]} | MyDiet`; if (pest === 'progreso') progreso.tras();
}
const probar = creaProbar({ app, estado: () => yo(), guarda, fi: (k, tam) => fi(k, tam), volver: () => { const xs = quitaNo(); if (xs.length) { guarda(); aviso(enSuSitio(xs).replace('En su lugar', 'He quitado del menú lo que no quieres. En su lugar')); } ir('perfil'); $('[data-a=probar]', app).focus({ preventScroll: true }); } });
const contador = creaContador({ app, panel, abre: (...a) => abre(...a), cierra: () => cierra(), datos: () => e, yo, persona, nombre, ligada: id => ligada(id), cambia, ir: p => { ir(p); $('h1', app).tabIndex = -1; $('h1', app).focus({ preventScroll: true }); }, dibuja: h => dibuja(h, MINI), fi: k => fi(k, 'chica'), pinta, verPlato: (dia, m, p) => pPlato(dia, m, M.compartido(m) ? undefined : p), recalcula: () => recalcula() });
const progreso = creaProgreso({ app, panel, abre: (...a) => abre(...a), cierra: () => cierra(), datos: () => e, yo, persona, nombre, ligada: id => ligada(id), cambia, ir: p => { ir(p); $('h1', app).tabIndex = -1; $('h1', app).focus({ preventScroll: true }); }, pinta, recalcula: () => recalcula(), conMenu: t => conMenu(t), verDia: (f, q) => contador.abreEn(f, q) });
function ir(p) { const de = pest; pest = p; enAlta = false; pinta(); scrollTo(0, 0); if (de === 'probar') nube?.alCerrar(); }

const cap = h => M.esCapricho(h) ? ', capricho' : '';
const yaPaso = dia => M.sumaDias(vista(), dia) < hoy();
const filaPlato = (h, dia, m, pre, p) => {
  if (h.fuera) return `<button type="button" class="fila" data-a="vuelvo" ${juega(dia, m, p)}><span class="hueco">${ico('fuera')}</span><span><b>Fuera de casa</b><small>${pre}. ${yaPaso(dia) ? 'Toca para apuntar lo que comiste' : 'Toca si al final comes en casa'}</small></span></button>`;
  return `<button type="button" class="fila ${h.hecho ? 'hecho' : ''}" data-a="plato" ${juega(dia, m, p)}>${dibuja(h)}<span><b>${esc(M.nombrePlato(h))}</b><small>${pre}${cap(h)}${h.hecho ? ', hecho' : `, ${POR_ID[h.r].min} min`}</small></span></button>`;
};
const dicePausa = () => { const p = pausa(); return `MyDiet está en pausa${p?.h ? ` hasta el ${diaLargo(p.h)}` : ''}.`; };
const planificarNota = (l, texto) => `<div class="nota-b"><p><b>${texto}</b></p><button type="button" class="b" data-a="planificar" data-l="${l}">Planificar la semana</button></div>`;

const aPunto = ({ cong = [], saca = [] }) => {
  const li = [...cong.map(x => `Al llegar de la compra, congela ${M.conNombre(x.k, x.g)}.`), ...saca.map(x => `Pasa a la nevera ${M.conNombre(x.k, x.g)} para ${{ C: 'la comida', N: 'la cena', D: 'el desayuno', M: 'la merienda' }[x.m]} de mañana.`)];
  return li.length ? `<section><h2>Para tenerlo a punto</h2><ul class="filas">${li.map(x => `<li class="tarea">${ico('frio')}<span>${esc(x)}</span></li>`).join('')}</ul></section>` : '';
};
function vHoy() {
  const s = semana(), i = diaHoy(), sig = M.sumaDias(lunesHoy(), 7), falta = !semana(sig);
  const fechaHoy = M.fecha(hoy()).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const par = pausa();
  if (par) {
    const lv = vuelta(), sv = lv && semana(lv), pend = sv ? M.lista(e, cat, sv) : [], boton = botonVuelta();
    return `<header><h1>Hoy</h1><p class="suave cuando">${fechaHoy}</p></header><article class="mesa"><div class="txt"><h2>En pausa</h2><p class="suave">${par.h ? `${familia() ? 'Volvéis' : 'Vuelves'} el ${diaLargo(par.h)}. ` : ''}Mientras tanto no se cuenta lo que ${familia() ? 'coméis' : 'comes'}, no se gasta la despensa y no hay nada que planificar.</p><div class="botones">${boton}<button type="button" class="b sec" data-a="reanudar">Reanudar hoy</button></div><button type="button" class="b tx" data-a="pausa">${par.h ? 'Cambiar el día de vuelta' : 'Poner el día de vuelta'}</button></div></article>${pend.length ? `<button type="button" class="fila suelta" data-a="verlista" data-l="${lv}"><span class="redondo">${ico('lista')}</span><span><b>La compra para la vuelta está pendiente</b><small>${pend.length} ${pend.length === 1 ? 'producto' : 'productos'}, unos ${eur(pend.reduce((a, x) => a + x.coste, 0))}</small></span></button>` : ''}${aPunto({ saca: M.descongela(e, s, i, lunesHoy()) })}`;
  }
  if (!s) {
    const prox = semana(sig);
    return `<header><h1>Hoy</h1><p class="suave cuando">${fechaHoy}</p></header><article class="mesa"><div class="txt"><h2>${prox ? 'Tu menú empieza el lunes' : 'Esta semana está sin planificar'}</h2><p class="suave">${prox ? 'Ya puedes ver la semana y la lista de la compra.' : 'Dinos qué días comes en casa y sale el menú con la compra.'}</p>${prox ? '<button type="button" class="b" data-pest="semana">Ver la semana</button>' : `<button type="button" class="b" data-a="planificar" data-l="${lunesHoy()}">Planificar la semana</button>`}</div></article>${contador.tarjeta()}${contador.revision()}${i === 6 ? aPunto({ saca: M.descongela(e, null, i, lunesHoy()) }) : ''}`;
  }
  const d = s.dias[i], hora = new Date().getHours();
  const orden = hora < 11 ? 'DCMN' : hora < 17 ? 'CMN' : hora < 20 ? 'MN' : 'N';
  const m = [...orden].find(x => { const q = H(d, x); return !q.fuera && !q.hecho && q.r; }), h = m && H(d, m);
  const t = M.tareas(e, s, i), avs = [];
  if (i === 6 && falta) avs.push(planificarNota(sig, 'Es domingo: toca preparar la semana que viene.'));
  const pend = M.lista(e, cat, s);
  if (pend.length && i < 6) avs.push(`<button type="button" class="fila suelta" data-pest="lista"><span class="redondo">${ico('lista')}</span><span><b>${s.compra.veces ? pend.length === 1 ? 'Falta 1 producto' : `Faltan ${pend.length} productos` : 'La compra está pendiente'}</b><small>${s.compra.veces ? 'Son para platos que has cambiado' : `${pend.length} ${pend.length === 1 ? 'producto' : 'productos'}, unos ${eur(pend.reduce((a, x) => a + x.coste, 0))}`}</small></span></button>`);
  avs.push(aPunto(t));
  const nuevos = sinMarcar(yo(), true);
  if (nuevos && marcados(yo(), true) < 20) avs.push(`<button type="button" class="fila suelta" data-a="probar"><span class="redondo">${ico('corazon')}</span><span><b>${nuevos} ${nuevos === 1 ? 'plato nuevo' : 'platos nuevos'} por marcar</b><small>Los Top salen más, y los que no quieras, nunca</small></span>${ico('sigue')}</button>`);
  const mom = m ? M.NOMBRE_MOMENTO[m] : '';
  const resto = M.MOMENTOS.filter(x => x !== m && (H(d, x).r || H(d, x).fuera));
  const mini = x => { const q = H(d, x), fuera = q.fuera || !meToca(q, x); return `<li><button type="button" class="mini ${q.hecho ? 'hecho' : ''}" data-a="${q.fuera ? 'vuelvo' : 'plato'}" ${juega(i, x)}>${q.fuera ? `<span class="hueco">${ico('fuera')}</span>` : dibuja(q, MINI)}<small>${M.NOMBRE_MOMENTO[x]}${q.fuera ? '' : cap(q)}${q.hecho ? ', hecho' : fuera && !q.fuera ? ', comes fuera' : ''}</small><b>${q.fuera ? 'Fuera de casa' : esc(M.nombrePlato(q))}</b></button></li>`; };
  return `<header><h1>Hoy</h1><p class="suave cuando">${fechaHoy}</p></header>
  ${h ? `<article class="mesa"><button type="button" class="ver" data-a="plato" ${juega(i, m)} aria-label="Ver ${esc(M.nombrePlato(h))}">${dibuja(h, GRANDE)}</button><div class="txt"><p class="suave">${mom}${cap(h)}, ${POR_ID[h.r].min} minutos${quienes(h, m) ? `, ${quienes(h, m)}` : ''}</p><h2>${esc(M.nombrePlato(h))}</h2><div class="botones"><button type="button" class="b" data-a="cocinar" ${juega(i, m)}>${'CN'.includes(m) ? 'Cocinar' : 'Preparar'}</button><button type="button" class="b sec" data-a="noapetece" ${juega(i, m)}>${familia() && M.compartido(m) ? 'Cambiar' : 'No me apetece'}</button></div></div></article>` : `<article class="mesa"><div class="txt"><h2>Ya está todo hecho</h2><p class="suave">${i < 6 ? `Mañana: ${esc(['C', 'N'].map(x => s.dias[i + 1][x]).filter(x => x.r && !x.fuera).map(x => minus(M.nombrePlato(x))).join(' y ') || 'comes fuera')}.` : 'Mañana empieza una semana nueva.'}</p></div></article>`}
  ${contador.tarjeta()}
  ${resto.length ? `<section><h2>El resto del día</h2><ul class="carril" tabindex="0" aria-label="El resto del día">${resto.map(mini).join('')}</ul></section>` : ''}
  ${contador.revision()}${avs.join('')}`;
}

const casilla = (h, dia, m, pasado) => {
  if (h.pausa) return `<li class="suave">${M.NOMBRE_MOMENTO[m]}: en pausa</li>`;
  if (h.fuera && !h.r && pasado) return '';
  if (h.fuera) return `<li><button type="button" class="fila casilla sin" data-a="vuelvo" ${juega(dia, m)}><span class="hueco">${ico('fuera')}</span><span><b>${familia() ? 'Nadie come en casa' : 'Fuera de casa'}</b><small>${M.NOMBRE_MOMENTO[m]}${yaPaso(dia) ? '. Toca para apuntar lo que comiste' : ''}</small></span></button></li>`;
  const q = quienes(h, m, false);
  return `<li><button type="button" class="fila casilla ${h.hecho ? 'hecho' : ''}" data-a="plato" ${juega(dia, m)}>${dibuja(h)}<span><b>${esc(M.nombrePlato(h))}</b><small>${M.NOMBRE_MOMENTO[m]}${cap(h)}, ${h.hecho ? 'hecho' : h.est ? ESTILOS[h.est].toLowerCase() : `${POR_ID[h.r].min} min`}${q ? `, ${q}` : ''}</small></span></button></li>`;
};
function vSemana() {
  const l = vista(), s = semana(l), act = lunesHoy(), sig = M.sumaDias(act, 7);
  const sel = semana(act) && semana(sig) ? `<div class="op">${[[act, 'Esta semana'], [sig, 'La próxima']].map(([k, n]) => `<button type="button" data-a="versem" data-l="${k}" aria-pressed="${k === l}">${n}</button>`).join('')}</div>` : '';
  const cab = `<header class="cab"><div><h1>Semana</h1><p class="suave">${dc(l)} al ${dc(M.sumaDias(l, 6))}</p></div>${s ? `<button type="button" class="b sec" data-a="planificar" data-l="${l}">Replanificar</button>` : ''}</header>`.replace(iniDe(l) > 6 ? /<button.*<\/button>/ : /$^/, '');
  if (!s && iniDe(l) > 6) return `${cab}<div class="vacio"><span class="redondo gr">${ico('semana')}</span><p>${dicePausa()}</p>${botonVuelta()}</div>`;
  if (!s) return `${cab}<div class="vacio"><span class="redondo gr">${ico('semana')}</span><p>Todavía no hay menú para esta semana.</p><button type="button" class="b" data-a="planificar" data-l="${l}">Planificar la semana</button></div>`;
  const b = M.balance(s), tramos = (m, p = yo().id) => { const o = []; s.dias.forEach((d, i) => { const h = d[m][p]; if (!h || !h.r || h.fuera) return; const u = o.at(-1); if (u && u.h.r === h.r && u.b === i - 1) u.b = i; else o.push({ h, a: i, b: i }); }); return o.map(t => `<li>${filaPlato(t.h, t.a, m, `${M.NOMBRE_MOMENTO[m]}, ${t.a === t.b ? minus(M.DIAS[t.a]) : `de ${minus(M.DIAS[t.a])} a ${minus(M.DIAS[t.b])}`}`, p)}</li>`).join(''); };
  const otros = e.personas.filter(q => q.id !== yo().id);
  return `${cab}${sel}${l === act && !semana(sig) && diaHoy() >= 5 && iniDe(sig) < 7 ? planificarNota(sig, 'Ya puedes preparar la semana que viene.') : ''}
  <div class="tira">${s.dias.map((d, i) => { const f = M.sumaDias(l, i); return `<button type="button" class="${f === hoy() ? 'hoy' : ''}" data-a="irdia" data-i="${i}" aria-label="Ir al ${minus(M.DIAS[i])} ${M.fecha(f).getDate()}">${M.DIAS[i].slice(0, 3)}<b>${M.fecha(f).getDate()}</b></button>`; }).join('')}</div>
  <section>${s.dias.map((d, i) => { if (d.C.pausa && d.N.pausa) return `<div class="dia" id="dia${i}"><h2 tabindex="-1">${M.DIAS[i]}</h2><p class="suave">En pausa</p></div>`; if (i < s.inicio && !d.C.r && !d.N.r) return ''; const f = M.sumaDias(l, i); return `<div class="dia" id="dia${i}"><h2 tabindex="-1">${M.DIAS[i]}${f === hoy() ? ', hoy' : ''}</h2><ul class="filas">${casilla(d.C, i, 'C', i < s.inicio)}${casilla(d.N, i, 'N', i < s.inicio)}</ul></div>`; }).join('')}</section>
  <section><h2>${familia() ? 'Tus desayunos y meriendas' : 'Desayunos y meriendas'}</h2><ul class="filas">${tramos('D')}${tramos('M')}</ul>
  ${otros.map(q => `<details class="plega"><summary>Los de ${esc(nombre(q))}</summary><ul class="filas">${tramos('D', q.id)}${tramos('M', q.id)}</ul></details>`).join('')}</section>
  <p class="suave">Platos de esta semana: ${b.pescado || 'ninguno'} con pescado${b.azul ? ` (${b.azul} de pescado azul)` : ''}, ${b.legumbre || 'ninguno'} con legumbre y ${b.roja || 'ninguno'} con carne roja.</p>
  ${iniDe(l) > 6 ? '' : filaMacros(iniDe(l), l)}`;
}

function basicos(s) { return [...new Set(M.activos(s).flatMap(x => M.basicosPlato(x.h).split(', ').filter(Boolean)))].sort(); }
const prodExtra = x => ({ P: cat.productos[x.id], k: x.id && M.alimentoDe(cat, x.id) });
// Lo añadido a mano, separado por quién lo ha añadido: primero lo tuyo. Lo de antes de la familia no tiene autor
const autores = x => { const ids = (x.de || []).filter(persona), mio = !familia() || ids.includes(yo().id); return [...(mio ? ['ti'] : []), ...(familia() ? ids.filter(id => id !== yo().id).map(id => nombre(persona(id))).sort((a, b) => a.localeCompare(b)) : [])]; };
function extras() {
  const g = new Map(); e.extra.forEach((x, i) => { const a = autores(x), t = a.length ? `Añadido por ${junta(a)}` : 'Añadido a mano'; if (!g.has(t)) g.set(t, { o: !a.length ? 2 : a[0] === 'ti' ? 0 : 1, xs: [] }); g.get(t).xs.push([x, i]); });
  return [...g].sort((a, b) => a[1].o - b[1].o || a[0].length - b[0].length || a[0].localeCompare(b[0])).map(([t, { xs }]) => grupoExtra(t, xs)).join('');
}
const grupoExtra = (titulo, xs) => `<section class="pasillo"><h2>${esc(titulo)}</h2><div class="filas">${xs.map(([x, i]) => { const { P, k } = prodExtra(x); return `<div class="item ${x.ya ? 'ya' : ''}"><label class="tic"><input type="checkbox" data-c="marcax" data-i="${i}" ${x.ya ? 'checked' : ''}><span>${ico('ok')}</span><span class="oculto">${esc(x.t)} cogido</span></label><button type="button" class="fila" data-a="extra" data-i="${i}">${fotoExtra(P, k)}<span><b>${esc(x.t)}</b><small>${cuantoExtra(x, P, k)}${cat.fuera[x.id] ? `. ${SINTIENDA}` : ''}</small></span><span class="pre" style="flex:none">${P ? eur(P.p * x.n) : ''}</span></button></div>`; }).join('')}</div></section>`;
const pTienda = creaTienda({ panel, abre, datos: () => ({ cat, extra: e.extra }) });
const pMas = () => pTienda({ titulo: 'Añadir a la lista', campo: '¿Qué más hace falta?', pista: 'Papel higiénico, yogures…', libre: true, re: pMas, elige: x => { let y; cambia(() => { y = M.anadirExtra(e, cat, { ...x, de: [yo().id] }); }, () => y ? `${y.t}${y.n > 1 ? `: ${y.n} en la lista` : ', en la lista'}` : 'La lista está llena'); } });
// Cambiar un artículo de la lista por otro: del menú (k, l) o añadido a mano (i)
function pCambiar({ k, l, i }) {
  const x = k ? M.lista(e, cat, semana(l)).find(y => y.k === k) : e.extra[i]; if (!x) return cierra();
  const de = k ? cat.productos[x.id]?.n || ALIMENTOS[k].nombre : x.t, base = k ? cat.porAlimento[k] : x.id ? [x.id] : [];
  const primero = [...new Set([...(k ? base : []), ...M.parecidos(cat, base)])].filter(id => id !== x.id), otros = k || x.id ? primero : M.buscarProductos(cat, x.t).map(y => y.id);
  $('#aviso span')?.click();
  pTienda({ titulo: 'Cambiar por otro', campo: `En lugar de ${esc(de)}`, pista: 'Busca en todo Mercadona', primero: otros, fuera: x.id, re: () => cierra(), elige: ({ id }) => {
    const n = cat.productos[id].n; cierra();
    cambia(() => k ? M.intercambiar(e, cat, semana(l), k, id, yo().id) : (M.cambiarExtra(e, cat, i, id), 'producto'), r => r === 'platos' ? `${n} en su lugar, también en tus platos` : r === 'aparte' ? `${n} en su lugar. Los platos con ${minus(ALIMENTOS[k].nombre)} no cambian` : r ? `${n} en su lugar` : 'La lista está llena');
  } });
}
function pExtra(i) {
  const x = e.extra[i]; if (!x) return cierra(); const { P, k } = prodExtra(x);
  $('#aviso span')?.click(); // el aviso taparía los botones de cantidad
  abre(x.t, `${P ? foto(P, k, 'grande') : ''}<div class="cuantos"><button type="button" class="redondo" data-x="menos" aria-label="Uno menos" ${x.n < 2 ? 'disabled' : ''}>${ico('menos')}</button><p aria-live="polite"><b>${cuantoExtra(x, P, k)}</b></p><button type="button" class="redondo" data-x="mas" aria-label="Uno más" ${x.n > 19 ? 'disabled' : ''}>${ico('mas')}</button></div><div class="botones centro"><button type="button" class="b sec" data-a="cambiar" data-i="${i}">${ico('cambia')}Cambiar por otro</button></div>${P ? codigo(P) : ''}`, '<button type="button" class="b sec" data-x="quita">Quitar</button><button type="button" class="b" data-x="coge">Lo tengo</button>', () => pExtra(i));
  const pon = (n, f) => { $(`[data-x=${n}]`, panel).onclick = f; }, suma = (n, d) => pon(n, () => { x.n += d; guarda(); pinta(); pExtra(i); const b = $(`[data-x=${n}]`, panel); (b.disabled ? $(`[data-x=${n === 'mas' ? 'menos' : 'mas'}]`, panel) : b).focus({ preventScroll: true }); });
  suma('menos', -1); suma('mas', 1);
  pon('quita', () => { cierra(); cambia(() => { e.extra.splice(i, 1); }, `${x.t}, fuera de la lista`); });
  pon('coge', () => { cierra(); cambia(() => { x.ya = 1; }); });
}
// Durante dos semanas se avisa de lo que ha dejado de estar en la tienda online y sale en esta lista
function desaparecidos(s, items) {
  const nuevo = id => cat.fuera[id] && M.entre(cat.fuera[id], hoy()) <= 14, ts = [];
  for (const x of items) {
    if (nuevo(x.id)) ts.push(`${cat.productos[x.id].n}. Tócalo en la lista para cambiarlo`);
    else if (x.id && s.compra.elegidos[x.k] !== x.id) { const v = cat.porAlimento[x.k].find(id => nuevo(id) && cat.productos[id].nota >= cat.productos[x.id].nota); if (v) ts.push(`${cat.productos[v].n}. Ahora sale ${cat.productos[x.id].n}`); }
  }
  for (const x of e.extra) if (nuevo(x.id)) ts.push(`${x.t}. Tócalo en la lista para cambiarlo`);
  return ts.length ? `<div class="nota-b fueras"><p><b>Ya no está${ts.length > 1 ? 'n' : ''} en la tienda online de Mercadona</b></p><ul>${ts.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '';
}
function vLista() {
  const l = vista(), s = semana(l), prox = l > hoy();
  const mas = `<button type="button" class="b sec" data-a="mas">${ico('mas')}Añadir</button>`, botones = `<div class="botones"><button type="button" class="b" data-a="enviar" data-l="${l}">${ico('enviar')}Enviar la lista</button><button type="button" class="b sec" data-a="hecha" data-l="${l}">Compra hecha</button></div><button type="button" class="b tx" data-a="pegar">Me han mandado la compra hecha</button>`;
  if (iniDe(s ? l : lunesHoy()) > 6) return `<header class="cab"><h1>Lista</h1>${mas}</header>${e.extra.length ? botones + extras() : ''}<div class="vacio"><span class="redondo gr">${ico('lista')}</span><p>${dicePausa()}</p>${botonVuelta()}</div>`;
  if (!s) return `<header class="cab"><h1>Lista</h1>${mas}</header>${e.extra.length ? botones + extras() : ''}<div class="vacio"><span class="redondo gr">${ico('lista')}</span><p>La lista sale del menú. Planifica la semana y aparecerá aquí.</p><button type="button" class="b" data-a="planificar" data-l="${lunesHoy()}">Planificar la semana</button></div>`;
  const items = M.lista(e, cat, s), tot = items.reduce((a, x) => a + x.coste, 0) + e.extra.reduce((a, x) => a + (cat.productos[x.id]?.p || 0) * x.n, 0), ya = items.filter(x => s.compra.marcados[x.k]).length + e.extra.filter(x => x.ya).length, total = items.length + e.extra.length, conT = s.tope && !s.compra.veces;
  const cab = `<header class="cab"><div><h1>Lista</h1><p class="suave">${prox ? `Para el ${dm(M.sumaDias(l, iniDe(l) % 7))}` : 'Para esta semana'}${tot ? `, unos ${eur(tot)}${conT && tot <= s.tope + 1 ? ` de ${enEuros(s.tope)}` : ''}` : ''}</p></div>${mas}</header>${conT && tot > s.tope + 1 ? `<p class="nota-b">Pasa ${eur(tot - s.tope)} de tu tope de ${enEuros(s.tope)}. ${e.extra.length ? 'Cuenta también lo que habéis añadido a mano. '.replace('habéis', familia() ? 'habéis' : 'has') : ''}Puedes cambiar algún plato o replanificar la semana.</p>` : ''}`;
  const sig = M.sumaDias(lunesHoy(), 7);
  const sel = semana() && semana(sig) ? `<div class="op">${[[lunesHoy(), 'Esta semana'], [sig, 'La próxima']].map(([k, n]) => `<button type="button" data-a="versem" data-l="${k}" aria-pressed="${k === l}">${n}</button>`).join('')}</div>` : '';
  if (!total) return `${cab}${sel}<div class="vacio"><span class="redondo gr">${ico('ok')}</span><h2>No falta nada</h2><p>Tienes en casa todo lo que pide el menú. Si cambias un plato y falta algo, aparecerá aquí.</p></div>`;
  const bs = basicos(s);
  return `${cab}${sel}<div class="cuenta"><span id="cuantos">${ya} de ${total} cogidos</span><div class="progreso" role="progressbar" aria-label="Productos cogidos" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${ya}"><i style="transform:scaleX(${ya / total})"></i></div></div>
  ${botones}${desaparecidos(s, items)}${extras()}
  ${PASILLOS.map((p, n) => { const xs = items.filter(x => ALIMENTOS[x.k].pasillo === n); return xs.length ? `<section class="pasillo"><h2>${p}</h2><div class="filas">${xs.map(x => { const P = cat.productos[x.id]; return `<div class="item ${s.compra.marcados[x.k] ? 'ya' : ''}"><label class="tic"><input type="checkbox" data-c="marca" data-k="${x.k}" data-l="${l}" ${s.compra.marcados[x.k] ? 'checked' : ''} ${x.id ? '' : 'disabled'}><span>${ico('ok')}</span><span class="oculto">${esc(ALIMENTOS[x.k].nombre)} cogido</span></label><button type="button" class="fila" data-a="producto" data-k="${x.k}" data-l="${l}">${foto(P, x.k)}<span><b>${esc(P ? P.n : ALIMENTOS[x.k].nombre)}</b><small>${P ? formato(x.k, P, x.n) + (cat.fuera[x.id] ? `. ${SINTIENDA}` : '') : 'No queda ninguna opción. Toca para cambiarlo en el menú'}</small></span><span class="pre" style="flex:none">${P ? eur(x.coste) : ''}</span></button></div>`; }).join('')}</div></section>` : ''; }).join('')}
  ${bs.length ? `<section><h2>Mira si te queda</h2><p>${esc(bs.join(', '))}, sal y pimienta. No están en la lista porque duran meses.</p></section>` : ''}
  <p class="suave peq">Precios del ${dm(cat.precios || cat.fecha)}. Se ponen al día cada semana; lo que va al peso puede variar.</p>`;
}

const donde = l => l.cong ? 2 : ALIMENTOS[l.k].pasillo === 6 || (ALIMENTOS[l.k].vida > 15 && ALIMENTOS[l.k].pasillo === 0) || ALIMENTOS[l.k].pasillo === 5 ? 1 : 0;
const fotoLote = l => l.id ? foto(cat.productos[l.id], l.k) : fi(l.k);
// Añadir a la despensa: el mismo buscador que en la lista. Si el menú usa ese alimento, se pregunta cuánto hay para descontarlo de la compra
const pDespensa = () => pTienda({ titulo: 'Añadir a la despensa', campo: '¿Qué tienes en casa?', pista: 'Arroz, leche, atún…', libre: true, hay: () => e.otros, vacio: 'Escribe qué tienes en casa.', re: pDespensa, elige: x => {
  const ks = M.comoAlimento(cat, x); if (ks.length) return pCuanto(x, ks);
  guardaOtro(x);
} });
const guardaOtro = x => { let y; cambia(() => { y = M.anadirExtra({ extra: e.otros }, cat, x); }, () => y ? `${y.t}${y.n > 1 ? `: ${y.n} en la despensa` : ', en la despensa'}` : 'La despensa está llena'); };
function pCuanto(x, ks) {
  const P = cat.productos[x.id], seguro = x.id && M.alimentoDe(cat, x.id), op = (n, v, t, si) => `<label><input type="radio" name="${n}" value="${v}" ${si ? 'checked' : ''}>${t}</label>`;
  $('#aviso span')?.click(); // el aviso taparía los botones
  abre('Añadir a la despensa', `<form id="fanade" data-id="${x.id || ''}" data-t="${esc(x.t || '')}" style="display:grid;gap:22px"><div class="fila">${fotoExtra(P, ks[0].k)}<span><b>${esc(P?.n || x.t.trim())}</b>${P ? `<small>${formato(ks[0].k, P, 1)}</small>` : ''}</span></div>
  ${seguro ? `<input type="hidden" name="k" value="${seguro}">` : `<fieldset class="op como"><legend>¿Cuenta en el menú como…?</legend>${ks.map((y, i) => op('k', y.k, esc(ALIMENTOS[y.k].nombre), y.si && !i)).join('')}${op('k', '', 'Nada de esto', !ks[0].si)}</fieldset>`}
  <fieldset class="op cuanto"><legend>¿Cuánto tienes?</legend>${[['.25', 'Un poco'], ['.6', 'Medio envase'], ['1', 'Un envase'], ['2', 'Dos envases']].map(([v, n]) => op('n', v, n, v === '1')).join('')}</fieldset></form>`, '<button type="button" class="b sec" data-x="vuelve">Volver</button><button type="submit" form="fanade" class="b">Añadir</button>');
  $('[data-x=vuelve]', panel).onclick = pDespensa;
}
function pOtro(i) {
  const x = e.otros[i]; if (!x) return cierra(); const { P, k } = prodExtra(x);
  $('#aviso span')?.click();
  abre(x.t, `${P ? foto(P, k, 'grande') : ''}<div class="cuantos"><button type="button" class="redondo" data-x="menos" aria-label="Uno menos" ${x.n < 2 ? 'disabled' : ''}>${ico('menos')}</button><p aria-live="polite"><b>${cuantoExtra(x, P, k)}</b></p><button type="button" class="redondo" data-x="mas" aria-label="Uno más" ${x.n > 19 ? 'disabled' : ''}>${ico('mas')}</button></div>`, '<button type="button" class="b sec" data-x="fin">Ya no queda</button><button type="button" class="b" data-a="cerrar">Listo</button>', () => pOtro(i));
  for (const [n, d] of [['menos', -1], ['mas', 1]]) $(`[data-x=${n}]`, panel).onclick = () => { x.n += d; guarda(); pinta(); pOtro(i); const b = $(`[data-x=${n}]`, panel); (b.disabled ? $(`[data-x=${n === 'mas' ? 'menos' : 'mas'}]`, panel) : b).focus({ preventScroll: true }); };
  $('[data-x=fin]', panel).onclick = () => { cierra(); cambia(() => { e.otros.splice(i, 1); }, 'Quitado de la despensa'); };
}
function vDespensa() {
  const s = semana() || semana(vista()), lib = M.libre(e, s);
  const cad = l => { const d = M.entre(hoy(), l.cad); return d < 0 ? 'Mira si sigue bien' : d === 0 ? 'Gástalo hoy' : d === 1 ? 'Aguanta hasta mañana' : d < 40 ? `Aguanta ${d} días` : 'Aguanta meses'; };
  const cab = `<header class="cab"><div><h1>Despensa</h1><p class="suave">Lo que tienes se descuenta de la compra.</p></div><button type="button" class="b sec" data-a="anadir">${ico('mas')}Añadir</button></header>`;
  if (!e.stock.length && !e.otros.length) return `${cab}<div class="vacio"><span class="redondo gr">${ico('despensa')}</span><p>Aquí aparecerá lo que compres. Si ya tienes aceite, arroz o conservas, añádelo y no saldrá en la lista.</p></div>`;
  return `${cab}${['Nevera', 'Despensa', 'Congelador'].map((n, i) => { const xs = e.stock.filter(l => donde(l) === i).sort((a, b) => a.cad.localeCompare(b.cad)); return xs.length ? `<section><h2>${n}</h2><ul class="filas">${xs.map(l => `<li><button type="button" class="fila" data-a="lote" data-u="${esc(l.u)}">${fotoLote(l)}<span><b>${esc(ALIMENTOS[l.k].nombre)}</b><small>${M.cantidad(l.k, l.g)}. ${cad(l)}${lib[l.k] > 20 ? `. Libre: ${M.cantidad(l.k, Math.min(l.g, lib[l.k]))}` : ''}</small></span></button></li>`).join('')}</ul></section>` : ''; }).join('')}
  ${e.otros.length ? `<section><h2>Otras cosas</h2><p class="suave">El menú no las usa, así que no se descuentan de la compra.</p><ul class="filas" style="margin-top:8px">${e.otros.map((x, i) => { const { P, k } = prodExtra(x); return `<li><button type="button" class="fila" data-a="otro" data-i="${i}">${fotoExtra(P, k)}<span><b>${esc(x.t)}</b><small>${cuantoExtra(x, P, k)}</small></span></button></li>`; }).join('')}</ul></section>` : ''}
  <p class="suave peq">Los días son orientativos. Manda siempre la fecha del envase, el olor y el aspecto.</p>`;
}

const OBJ = { perder: 'Perder grasa', recomponer: 'Perder grasa y ganar músculo a la vez', ganar: 'Ganar músculo', mantener: 'Mantenerme' };
const objTexto = (p, propio) => p.objetivo === 'mantener' && !propio ? 'Mantenerse' : OBJ[p.objetivo];
const ACT = { poca: 'Casi todo el día sentado', media: 'Me muevo bastante', alta: 'Trabajo físico o de pie' };
const RACION = { p: 'pequeña', n: 'normal', g: 'grande' };
const resumenDatos = p => p.simple ? `Ración ${RACION[p.simple]}, ${p.edad} años` : `${p.peso.toLocaleString('es-ES')} kg, ${p.altura} cm, ${p.edad} años`;
const cuantos = (q, v) => Object.values(q.gustos).filter(x => x === v).length;
const diasTexto = is => { if (is.length === 7) return 'todos los días'; const g = []; for (const i of is) { const u = g.at(-1); if (u && u[1] === i - 1) u[1] = i; else g.push([i, i]); } return junta(g.flatMap(([a, b]) => b - a >= 2 ? [`de ${minus(M.DIAS[a])} a ${minus(M.DIAS[b])}`] : b > a ? [minus(M.DIAS[a]), minus(M.DIAS[b])] : [minus(M.DIAS[a])])); };
function textoHorario(x, fuera = x.fuera) {
  const propio = x.id === yo().id, c = [0, 1, 2, 3, 4, 5, 6].filter(i => fuera[i + 'C']), n = [0, 1, 2, 3, 4, 5, 6].filter(i => fuera[i + 'N']);
  if (!c.length && !n.length) return propio ? 'Como siempre en casa' : 'Come siempre en casa';
  return `${propio ? 'Como' : 'Come'} fuera ${[c.length && `la comida ${diasTexto(c)}`, n.length && `la cena ${diasTexto(n)}`].filter(Boolean).join(' y ')}`;
}
// Quien ya usa la app en su móvil cambia lo suyo desde allí
const ligada = id => id !== yo().id && !!nube?.ligadas().has(id);
const cara = (q, si = true) => `<span class="cara ${si ? 'si' : ''}"><i aria-hidden="true">${esc(inicial(q))}</i></span>`;
function vPerfil() {
  const q = yo(), p = q.perfil, o = M.objetivos(p), n = p.entrenos.filter(Boolean).length;
  const dif = !p.simple && p.pesos.length > 1 ? p.pesos.at(-1).kg - p.pesos[0].kg : 0;
  const otros = e.personas.filter(x => x.id !== q.id);
  return `<header class="cab"><h1>Perfil</h1>${marca}</header>
  ${o.avisos.map(a => `<p class="nota-b">${esc(a)}</p>`).join('')}
  <section>${familia() ? `<h2>${esc(nombre(q))}</h2>` : ''}<ul class="filas">
  <li><button type="button" class="fila" data-a="datos"><span><b>${resumenDatos(p)}</b><small>${p.simple ? 'Pon tu peso y tu altura para tener tu propio objetivo' : Math.abs(dif) >= .1 ? `${dif > 0 ? 'Has subido' : 'Has bajado'} ${Math.abs(dif).toLocaleString('es-ES', { maximumFractionDigits: 1 })} kg desde el ${dm(p.pesos[0].f)}` : 'Toca para cambiar tus datos'}</small></span>${ico('sigue')}</button></li>
  ${p.simple ? `<li><button type="button" class="fila" data-a="objetivo"><span><b>${comeAsi(p)}</b><small>Toca para cambiarla</small></span>${ico('sigue')}</button></li>` : `<li><button type="button" class="fila" data-a="objetivo"><span><b>${OBJ[p.objetivo]}</b><small>${textoRitmo(p) ? textoRitmo(p) + '. ' : ''}${comeAsi(p)}. ${n === 0 ? 'Sin entrenos' : n === 1 ? '1 entreno a la semana' : `${n} entrenos a la semana`}</small></span>${ico('sigue')}</button></li>`}
  <li><button type="button" class="fila" data-a="progreso" data-p="estrategia"><span><b>${miles(o.kcal)} kcal al día</b><small>${miles(o.prot)} g de proteína, ${miles(o.hid)} de hidratos y ${miles(o.grasa)} de grasa</small></span>${ico('sigue')}</button></li>
  <li><button type="button" class="fila" data-a="gustos"><span><b>Mis gustos</b><small>${cuantos(q, 4)} que te encantan y ${cuantos(q, 0)} que no comes</small></span>${ico('sigue')}</button></li>
  <li><button type="button" class="fila" data-a="probar"><span><b>¿Qué platos te gustan?</b><small>${marcados(q) ? `${marcados(q)} marcados, ${sinMarcar(q)} por marcar` : `${sinMarcar(q, true)} nuevos por marcar`}</small></span>${ico('sigue')}</button></li>
  ${familia() ? `<li><button type="button" class="fila" data-a="horario"><span><b>Cuándo como fuera</b><small>${textoHorario(q)}</small></span>${ico('sigue')}</button></li>` : ''}
  <li><button type="button" class="fila" data-a="pausa"><span><b>${pausa() ? 'En pausa' : 'Poner en pausa'}</b><small>${pausa()?.h ? `Hasta el ${diaLargo(pausa().h)}` : pausa() ? 'Hasta que la reanudes' : 'Vacaciones o unos días sin seguir el menú'}</small></span>${ico('sigue')}</button></li></ul></section>
  <section><h2>Familia</h2><p class="suave">${familia() ? 'Comida y cena son las mismas para todos, con la ración de cada uno. Desayunos y meriendas, cada uno los suyos.' : 'Si comes con más gente, añádela: comida y cena serán las mismas para todos, con la ración de cada uno.'}</p>
  <ul class="filas">${otros.map(x => `<li><button type="button" class="fila" data-a="persona" data-q="${x.id}">${cara(x)}<span><b>${esc(nombre(x))}</b><small>${textoHorario(x)}</small></span>${ico('sigue')}</button></li>`).join('')}
  <li><button type="button" class="fila" data-a="nueva"><span class="redondo">${ico('mas')}</span><span><b>Añadir a alguien</b><small>Para repartir las raciones en casa</small></span></button></li></ul>
  ${nube?.fila() || ''}</section>
  <section><h2 id="tApar">Apariencia</h2><div class="op juntos" role="group" aria-labelledby="tApar" style="margin-top:14px">${[['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, n]) => `<button type="button" data-a="tema" data-v="${k}" aria-pressed="${tema.elegido() === k}">${n}</button>`).join('')}</div><p class="suave" style="margin-top:10px">Automático usa el modo de tu móvil. Solo cambia en este dispositivo.</p></section>
  <section class="sobre"><h2>Sobre MyDiet</h2><details class="grupo"><summary>En qué se basa el menú</summary><div><p>Las cantidades salen del peso, el objetivo, la proteína y la grasa elegidas y los entrenos de cada uno. Las calorías son un tope y la proteína, un mínimo; en hidratos y grasa hay algo de margen de un día a otro.</p><p>Una vez por semana sale un capricho salado y otro dulce. Salen enteros, para disfrutarlos. Para compensarlos, el resto de ese día es más ligero (hasta un 30 % menos) y, si hace falta, los demás días bajan como mucho un 6 %. Se quitan hidratos y grasa, y se guarda la proteína todo lo posible.</p></div></details>
  <details class="grupo"><summary>Criterios y fuentes</summary><div>
  <p>Proteína: si entrenas dos días o más, 2 g por kilo para perder grasa, 1,8 para ganar músculo y 1,7 para mantenerte. Por encima de 1,6 g ya no se gana más músculo (<a href="https://pubmed.ncbi.nlm.nih.gov/28698222/" target="_blank" rel="noopener">Morton y otros, 2018</a>), pero al recortar calorías conviene algo más: de 2,3 a 3,1 g por kilo de masa magra en deportistas (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492" target="_blank" rel="noopener">Helms y otros, 2014</a>). Si no entrenas, entre 1,3 y 1,6 g. Eso es la proteína «Alta»; la «Normal» es un 10 % menos, la «Baja» un 20 % menos y la «Muy alta» un 20 % más.</p>
  <p>Grasa e hidratos: la grasa se lleva un 22, un 30 o un 40 % de la energía, según la que elijas, y los hidratos el resto. Nunca baja de 0,7 g por kilo. Con pocas o con muchas grasas se pierde más o menos lo mismo si las calorías son iguales (<a href="https://pubmed.ncbi.nlm.nih.gov/28630601/" target="_blank" rel="noopener">Sociedad Internacional de Nutrición Deportiva, 2017</a>). Los días que entrenas suben los hidratos.</p>
  <p>Ritmo: para perder grasa sin perder músculo se aconseja entre un 0,5 y un 1 % del peso a la semana (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492" target="_blank" rel="noopener">Helms y otros, 2014</a>). Más despacio también vale, y por encima de un 0,75 % la app avisa de que es rápido. Para ganar músculo, el exceso es como mucho de un 12 % de las calorías (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710" target="_blank" rel="noopener">Iraki y otros, 2019</a>).</p>
  <p>Mínimo: el objetivo no baja de 30 kcal por kilo de masa magra sin contar el ejercicio, que es donde empiezan los problemas en deportistas (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7483688" target="_blank" rel="noopener">revisión sobre baja disponibilidad de energía</a>).</p>
  <p>Raciones por semana: el planificador busca al menos 3 de pescado, con prioridad al azul, y 4 de legumbre, con poca carne roja. Lo recomienda la <a href="https://www.aesan.gob.es/actualidad/actualidad-noticias/recomendaciones_dieteticas" target="_blank" rel="noopener">AESAN (2022)</a>. En carne de ave y huevos es más flexible que la AESAN, que aconseja un máximo de 3 raciones de carne y 4 huevos.</p>
  <p>Gasto: al principio se estima con la fórmula de Mifflin-St Jeor, tu actividad y tus entrenos, siempre a la baja. Con dos semanas de pesos y comidas apuntadas se mide el tuyo de verdad: lo que comes menos lo que cambia tu peso, a 7700 kcal por kilo. Los objetivos se revisan cada semana, y solo cambian si lo aceptas.</p>
  <p>Comida de fuera: las cifras son aproximadas y tiran por lo alto.</p>
  <p>Ración sin peso: se calcula con un peso y una altura de referencia para la edad y el sexo, sin objetivo. La pequeña es un 15 % menos y la grande un 15 % más.</p>
  <p>Gustos: lo que alguien marca con «Nunca» no sale cuando come en casa. Si come con más gente, lo que marca con «Poco» tampoco: se deja para los días que come fuera, y así los demás aprovechan para comer lo que a esa persona no le gusta. Si come solo, lo que marca con «Poco» sale como mucho una vez a la semana.</p>
  <p>Platos: uno marcado con «No» nunca sale cuando esa persona come en casa, y se quita también de la semana ya hecha. En comidas y cenas sale de todo, también platos sin marcar: los de «Me gusta» y los «Top» salen algo más, y ninguno se repite en la misma semana. En desayunos y meriendas, los «Top» salen el triple y se pueden repetir.</p>
  <p>Nota de los productos: 45 puntos por perfil nutricional, 35 por ingredientes y procesado, 10 por micronutrientes y 10 por origen y etiqueta. Los pesos son un criterio propio de esta app, no un estándar científico. Datos de Mercadona y de <a href="https://es.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (licencia ODbL).</p>
  <p>Esta app es personal y no tiene relación con Mercadona.</p>
  <p>Esto no sustituye a un nutricionista. Si tienes una enfermedad, tomas medicación o estás embarazada, consulta antes.</p></div></details>
  <details class="grupo"><summary>De dónde salen las fotos</summary><div><p>Las de productos son de la tienda online de Mercadona. Las de platos están creadas con IA a partir de la receta, así que el tuyo puede quedar algo distinto. Si un plato aún no tiene foto o le cambias un ingrediente, verás sus ingredientes.</p></div></details></section>
  <section><h2>Tus datos</h2><p>${nube?.activa() ? 'Se guardan en este móvil y se comparten al momento con tu familia. Haz una copia de vez en cuando.' : 'Se guardan solo en este dispositivo. Haz una copia de vez en cuando: si borras los datos del navegador, se pierden.'}</p><div class="botones" style="margin-top:12px"><button type="button" class="b sec" data-a="copia">Descargar copia</button><button type="button" class="b sec" data-a="importar">Recuperar copia</button><button type="button" class="b tx peligro" data-a="borrar">Borrar todo</button></div><input type="file" id="fich" accept=".json,application/json" hidden></section>`;
}
function pPersona(id) {
  const x = persona(id); if (!x) return cierra();
  const p = x.perfil, suya = ligada(id);
  abre(nombre(x), `<ul class="filas">
    ${suya ? `<li class="fila"><span><b>Usa MyDiet en su móvil</b><small>Sus datos y sus gustos los cambia desde allí</small></span></li>` : `
    <li><button type="button" class="fila" data-a="datos" data-q="${id}"><span><b>${resumenDatos(p)}</b><small>${p.simple ? 'Sin peso: la ración sale de la edad y el sexo' : 'Toca para cambiar sus datos'}</small></span>${ico('sigue')}</button></li>
    ${p.simple ? `<li><button type="button" class="fila" data-a="objetivo" data-q="${id}"><span><b>${comeAsi(p)}</b><small>Toca para cambiarla</small></span>${ico('sigue')}</button></li>` : `<li><button type="button" class="fila" data-a="objetivo" data-q="${id}"><span><b>${objTexto(p)}</b><small>${textoRitmo(p) ? textoRitmo(p) + '. ' : ''}${comeAsi(p)}</small></span>${ico('sigue')}</button></li>`}
    <li><button type="button" class="fila" data-a="gustos" data-q="${id}"><span><b>Sus gustos</b><small>${cuantos(x, 4) + cuantos(x, 3) ? `${cuantos(x, 4) + cuantos(x, 3)} que le gustan` : 'Ninguno marcado'}${cuantos(x, 0) ? ` y ${cuantos(x, 0)} que no come` : ''}</small></span>${ico('sigue')}</button></li>`}
    <li><button type="button" class="fila" data-a="horario" data-q="${id}"><span><b>Cuándo come fuera</b><small>${textoHorario(x)}</small></span>${ico('sigue')}</button></li></ul>
    ${suya ? '' : `<div class="botones" style="margin-top:12px"><button type="button" class="b tx peligro" data-a="quitar" data-q="${id}">Quitar de la familia</button></div>`}`);
}
// Lo de siempre: qué comidas hace fuera cada uno. Marcado = come en casa.
const dHorario = (fuera, ini = 0, pre = '') => `<div class="rejilla horario"><span></span><b>Comida</b><b>Cena</b>${M.DIAS.map((d, i) => i < ini ? '' : `<b>${d}</b>${['C', 'N'].map(m => `<label class="come"><input type="checkbox" name="h${pre}${i}${m}" ${fuera[i + m] ? '' : 'checked'}><span class="en">En casa</span><span class="fu" aria-hidden="true">Fuera</span><span class="oculto">, ${m === 'C' ? 'comida' : 'cena'} del ${minus(d)}</span></label>`).join('')}`).join('')}</div>`;
const leeHorario = (d, ini = 0, pre = '') => { const f = {}; M.DIAS.forEach((_, i) => ['C', 'N'].forEach(m => { if (i >= ini && !d.has(`h${pre}${i}${m}`)) f[i + m] = 1; })); return f; };
function pHorario(id) {
  const x = persona(id) || yo(), propio = x.id === yo().id;
  abre(propio ? 'Cuándo como fuera' : `Cuándo come fuera ${nombre(x)}`, `<form id="fhorario" data-q="${x.id}" style="display:grid;gap:16px"><p class="suave">Quita lo que ${propio ? 'sueles' : 'suele'} comer fuera de casa. Cuenta cada vez que planificas, y esa semana lo puedes cambiar.</p>${dHorario(x.fuera)}</form>`, '<button type="submit" form="fhorario" class="b">Guardar</button>');
}
function pNueva() {
  abre('Añadir a alguien', `<form id="fnueva" novalidate style="display:grid;gap:22px"><p class="suave">Si va a usar MyDiet en su móvil, podrá cambiar sus datos y sus gustos desde allí.</p>${fNombre('', false)}${fDatos({ simple: 'n' }, true, false)}</form>`, '<button type="submit" form="fnueva" class="b">Añadir</button>');
}

// ——— Paneles
let vuelveA = null; // al cerrar, el foco vuelve a donde estaba aunque la pantalla se haya pintado de nuevo
const sinFoco = () => { const a = document.activeElement; return !a || a === document.body || !!a.closest('dialog:not([open])'); };
function abre(titulo, cuerpo, pie = '', re = null) {
  const y = re && panel.open ? $('.pcue', panel)?.scrollTop : 0;
  abierto = re;
  panel.innerHTML = `<div class="pcab"><h2 id="ptit" tabindex="-1">${esc(titulo)}</h2><button type="button" class="redondo" data-a="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></div><div class="pcue" tabindex="0">${cuerpo}</div>${pie ? `<div class="pie">${pie}</div>` : ''}`;
  if (!panel.open) { vuelveA = sitio(app); panel.showModal(); }
  if (!panel.contains(document.activeElement)) $('#ptit').focus({ preventScroll: true });
  recolocaAviso();
  if (y) $('.pcue', panel).scrollTop = y;
}
// Si lo que se tocó ya no existe, el foco va al título de la pantalla
function devuelve(f) { if (!sinFoco() || f?.()) return; const h = $('h1', app); if (h && f) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
function cierra() { if (panel.open && !haciendo) { panel.close(); devuelve(vuelveA); } }
panel.addEventListener('cancel', ev => { if (haciendo) ev.preventDefault(); });
panel.addEventListener('close', () => { if (panel.open) return; devuelve(vuelveA); vuelveA = null; abierto = null; recolocaAviso(); nube?.alCerrar(); });
panel.addEventListener('click', ev => { if (ev.target === panel) { const r = panel.getBoundingClientRect(); if (ev.clientY < r.top || ev.clientX < r.left || ev.clientX > r.right) cierra(); } });

const semDe = () => semana(pest === 'hoy' ? lunesHoy() : pest === 'contador' ? contador.lunes() : vista());
const esRepetido = m => m === 'D' || m === 'M';
// Desayunos y meriendas se cambian en todos los días que quedan con ese mismo plato
function diasIguales(s, dia, m, p) { const h = H(s.dias[dia], m, p); if (!esRepetido(m)) return [dia]; return s.dias.map((d, i) => i).filter(i => { const q = H(s.dias[i], m, p); return i >= dia && q.r === h.r && !q.hecho && !q.fuera; }); }
function pone(s, dia, m, id, est, p) { for (const i of POR_ID[id].cap ? [dia] : diasIguales(s, dia, m, p)) M.cambiar(e, cat, s, i, m, id, est, M.compartido(m) ? null : p); }
// ¿Quién come en casa? Se toca a alguien para quitarlo o ponerlo ese día
const fQuien = (h, j) => `<fieldset class="quien"><legend>¿Quién come en casa?</legend><div>${e.personas.map(q => { const si = !(h.fuera || h.no[q.id]); return `<button type="button" class="b sec persona ${si ? 'si' : ''}" data-a="quien" data-q="${q.id}" ${j} aria-pressed="${si}">${cara(q, si)}${esc(nombre(q))}</button>`; }).join('')}</div></fieldset>`;
function pQuien(dia, m) {
  const s = semDe(), h = s.dias[dia][m];
  abre(`${M.NOMBRE_MOMENTO[m]} del ${minus(M.DIAS[dia])}`, `${fQuien(h, juega(dia, m))}<p class="suave" style="margin-top:12px">${h.fuera ? 'Ahora no come nadie en casa. Si alguien vuelve, sale un plato que pueda comer.' : 'Las raciones se ajustan a quien come.'}</p>`, h.r && !h.fuera ? `<button type="button" class="b" data-a="plato" ${juega(dia, m)}>Ver el plato</button>` : '');
}
const gente = (h, m, p) => { const g = M.comen(e, { ...h, fuera: false }, m, p); return g.length ? g : e.personas; };
const PARTE = { p: 'proteína', c: 'hidrato' };

function pPlato(dia, m, p, todas = false) {
  const s = semDe(), h = H(s.dias[dia], m, p), r = POR_ID[h?.r];
  if (!h?.r) return cierra();
  const re = () => pPlato(dia, m, p, todas), j = juega(dia, m, p), mio = M.compartido(m) || p === yo().id, de = persona(p);
  const vez = ++nPlato; // los parecidos se buscan aparte y llegan un instante después
  const comprada = s.compra.veces > 0, varios = familia() && M.compartido(m), notaVarios = varios ? '<p class="suave">Solo salen platos que pueden comer todos los que comen ese día.</p>' : '';
  const fila = a => `<li><button type="button" class="fila" data-a="elige" data-r="${a.r.id}" ${j}>${dibuja(deAlt(a))}<span><b>${esc(M.nombrePlato(deAlt(a)))}</b><small>${a.r.cap ? 'Capricho, ' : ''}${a.r.min} min${a.r.prep ? ', con plato preparado' : ''}${comprada ? a.faltan.length ? `. Falta ${esc(a.faltan.slice(0, 2).map(k => minus(ALIMENTOS[k].nombre)).join(' y '))}${a.faltan.length > 2 ? ` y ${a.faltan.length - 2} más` : ''}` : '. Tienes todo' : ''}</small></span></button></li>`;
  // Quién come: se toca para quitar o poner a alguien ese día
  const comen = varios && !h.hecho ? fQuien(h, j) : '';
  const rep = varios ? M.reparto(e, h, m) : [];
  const reparto = rep.length > 1 ? `<section><h3>Cuánto le toca a cada uno</h3><p class="suave">Cocina todo junto y sirve a cada uno su parte del total.</p><ul class="filas">${rep.sort((a, b) => b.parte - a.parte).map(x => `<li class="fila reparto"><span class="cara si"><i aria-hidden="true">${esc(inicial(x.p))}</i></span><span><b>${esc(nombre(x.p))}: ${Math.round(x.parte * 100)} %</b><small>${esc(suParte(h, x))}</small></span></li>`).join('')}</ul></section>` : '';
  const nota = mio && !esRepetido(m) || (esRepetido(m) && p === yo().id) ? `<fieldset class="op"><legend>${familia() ? 'A ti este plato' : '¿Te gusta este plato?'}</legend>${[-1, 1, 2].map(v => [v, M.PLATO[v]]).map(([v, n]) => `<label><input type="radio" name="nota" data-c="nota" data-r="${r.id}" value="${v}" ${M.marcaDe(yo(), r.id) === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset><p class="suave" style="margin-top:-8px">Para quitar la marca, tócala otra vez.</p>` : '';
  const fuera = h.hecho ? '<p class="suave">Ya hecho</p>' : varios ? '' : `<button type="button" class="b tx" data-a="fuera" ${j}>${de && de.id !== yo().id ? `Ese día ${esc(nombre(de))} come fuera` : 'Ese día como fuera'}</button>`;
  abre(M.nombrePlato(h), `
    <div class="dplato">${conFoto(h)}<div><p>${M.NOMBRE_MOMENTO[m]} del ${minus(M.DIAS[dia])}${de && de.id !== yo().id ? `, de ${esc(nombre(de))}` : ''}</p><p class="suave">${r.cap ? 'Capricho. ' : ''}${r.min} minutos. ${r.estilo.split(' ').map(x => ESTILOS[x]).join(', ').toLowerCase().replace(/^./, c => c.toUpperCase())}</p>${fuera}</div></div>
    ${comen}
    ${h.hecho || esRepetido(m) ? '' : `<fieldset class="op"><legend>¿Cómo la quieres?</legend>${[['', 'Me da igual'], ...Object.entries(ESTILOS).filter(([k]) => !r.cap || h.est === k || ESTILOS_CAP.has(k))].map(([k, n]) => `<label><input type="radio" name="est" data-c="estilo" value="${k}" ${j} ${h.est === k ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>`}
    <section><h3>Ingredientes${rep.length > 1 ? ` para ${rep.length}` : ''}</h3><ul class="filas">${Object.entries(h.ing).map(([k, g]) => { const eq = !h.hecho && k !== h.postre && M.equivalentes(gente(h, m, p), k, Object.keys(h.ing)).length; const cuerpo = `${fi(k, 'chica')}<span><b>${esc(ALIMENTOS[k].nombre)}</b><small>${M.cantidad(k, g)}${k === h.postre ? ', de postre' : ''}</small></span>`; return `<li>${eq ? `<button type="button" class="fila" data-a="cambiaing" data-k="${k}" ${j} aria-label="Cambiar ${esc(ALIMENTOS[k].nombre)}">${cuerpo}${ico('cambia')}</button>` : `<div class="fila">${cuerpo}</div>`}</li>`; }).join('')}</ul></section>
    ${cambios(h) ? `<p class="suave">Cambios en esta receta: ${esc(cambios(h))}.</p>` : ''}
    ${reparto}
    ${h.hecho ? '' : `<section id="otrosplatos" data-vez="${vez}" aria-busy="true"><h3>Cambiar por otro ${r.cap ? 'capricho' : 'plato'}</h3>${notaVarios}<p class="suave">Buscando platos…</p></section>`}
    ${nota}
    <section><h3>Preparación</h3><ol class="puntos">${M.pasosPlato(h).map((x, i) => `<li style="grid-template-columns:26px 1fr"><b>${i + 1}</b><span>${paso(x, h)}</span></li>`).join('')}</ol></section>`,
    h.hecho ? '' : `<button type="button" class="b" data-a="cocinar" ${j}>${'CN'.includes(m) ? 'Cocinar' : 'Preparar'}</button>`, re);
  if (h.hecho) return;
  const q = M.compartido(m) ? null : p, y = $('.pcue', panel).scrollTop;
  calcula('alternativas', { e, lunes: s.lunes, dia, m, est: h.est, p: q }, () => M.alternativas(e, cat, s, dia, m, h.est, q).map(({ r, subs, faltan }) => ({ id: r.id, subs, faltan }))).then(xs => {
    const sec = $(`#otrosplatos[data-vez="${vez}"]`, panel); if (!sec) return;
    const alts = xs.map(x => ({ ...x, r: POR_ID[x.id] })), ver = alts.slice(0, todas ? 40 : 4); sec.removeAttribute('aria-busy');
    sec.innerHTML = alts.length ? `<h3>Cambiar por otro ${r.cap ? 'capricho' : 'plato'}</h3>${notaVarios}<ul class="filas">${ver.map(fila).join('')}</ul>${alts.length > ver.length ? `<button type="button" class="b tx" data-a="vertodas" ${j}>Ver ${alts.length - ver.length} más</button>` : ''}` : h.est || r.cap ? `<p class="suave">No hay más ${r.cap ? 'caprichos' : 'platos'}${h.est ? ' de este estilo' : ''} con ${varios ? 'los gustos de todos' : 'tus gustos'}.</p>` : '';
    if (r.cap) sec.insertAdjacentHTML('beforeend', `<div class="botones" style="margin-top:14px">${aNormal(m, j)}</div>`);
    if (y && todas) $('.pcue', panel).scrollTop = y;
  }).catch(() => {});
}
let nPlato = 0;
const ESTILOS_CAP = new Set(Object.values(POR_ID).filter(r => r.cap).flatMap(r => r.estilo.split(' ')));
// «120 g de pollo, 80 g de arroz en crudo»: lo que decide que a cada uno le cuadre el día
// Lo que se pesa antes de cocinarlo. Lo que ya se compra cocido, curado o listo no lleva «en crudo»
const seCuece = k => { const a = ALIMENTOS[k]; return !/cocid|hech|ahumad|curad|asad|conserva/i.test(a.nombre) && (a.pasillo === 1 || a.pasillo === 2 || ['cereal', 'tuberculo'].includes(a.g) || (a.g === 'legumbre' && /sec[ao]s/i.test(a.nombre))); };
const suParte = (h, x) => { const pr = POR_ID[h.r].ing.filter(i => i.r).map(i => h.subs[i.k] || i.k).filter(k => x.ing[k]); const crudo = pr.filter(seCuece), t = k => `${M.cantidad(k, x.ing[k])} de ${minus(ALIMENTOS[k].nombre)}`; return crudo.length === pr.length && pr.length > 1 ? `${junta(pr.map(t))}, en crudo` : pr.map(k => t(k) + (crudo.includes(k) ? ' en crudo' : '')).join(', '); };
// «judías verdes en lugar de brócoli»
const cambios = h => Object.entries(h.subs).filter(([a]) => POR_ID[h.r].ing.some(i => i.k === a) || POR_ID[h.r].sab.includes(a)).map(([a, b]) => `${nombreCorto(b)} en lugar de ${nombreCorto(a)}`).join(', ');
const paso = (p, h) => esc(p).replace(/\{(\w+)\}/g, (_, k2) => { const a = ALIMENTOS[k2]; return a.udNombre ? `<b>${M.cantidad(k2, h.ing[k2] || 0)}</b>` : `<b>${M.conNombre(k2, h.ing[k2] || 0)}</b>`; }).replace(/ ?\[\[(\d+)\]\]/g, (_, n) => ` (${n} min)`);

// ——— Calorías y macros: solo para quien quiera mirarlas
const filaMacros = (i, l) => `<button type="button" class="fila suelta" data-a="macros" data-i="${i}" data-l="${l}"><span><b>Calorías y macros</b><small>${familia() ? 'De cada uno, por día' : 'Por día y por comida'}</small></span>${ico('sigue')}</button>`;
const miles = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
function pMacros(l, dia, q) {
  const s = semana(l); if (!s) return cierra();
  const p = persona(q) || yo(), { comidas, meta, total: [kcal, prot, hid, grasa] } = M.macros(e, s, p, dia), hay = comidas.some(c => c.n), conCapricho = comidas.some(c => c.n && M.esCapricho(c.h)), energia = 4 * prot + 4 * hid + 9 * grasa || 1, fuera = comidas.filter(c => !c.n).map(c => minus(M.NOMBRE_MOMENTO[c.m]));
  const bot = (d, si, t, mas = '') => `<button type="button" data-a="macros" data-l="${l}" ${d} aria-pressed="${si}"${mas}>${t}</button>`;
  const barraM = (n, g, de, k) => `<li><div><b>${n}</b><span>${miles(g)} de ${miles(de)} g</span></div><div class="progreso" aria-hidden="true"><i style="transform:scaleX(${Math.min(1, g / de).toFixed(3)})"></i></div><small>${Math.round(100 * k * g / energia)} % de la energía</small></li>`;
  abre('Calorías y macros', `
    ${familia() ? `<div class="op" role="group" aria-label="Persona">${e.personas.map(x => bot(`data-i="${dia}" data-q="${x.id}"`, x === p, esc(nombre(x)))).join('')}</div>` : ''}
    <div class="op diasm" role="group" aria-label="Día">${M.DIAS.map((n, i) => bot(`data-i="${i}" data-q="${p.id}"`, i === dia, 'LMXJVSD'[i], ` aria-label="${n}"`)).join('')}</div>
    ${hay ? `<p class="kcal"><b>${miles(kcal)}</b> kcal<small>De ${miles(meta.kcal)} que ${p.id === yo().id ? 'te' : 'le'} tocan ${comidas.every(c => c.n) ? 'ese día' : 'en casa ese día'}${conCapricho ? ', con el resto más ligero por el capricho' : ''}</small></p>
    <ul class="macros">${barraM('Proteína', prot, meta.prot, 4)}${barraM('Hidratos', hid, meta.hid, 4)}${barraM('Grasa', grasa, meta.grasa, 9)}</ul>
    <section><h3>Por comidas</h3><ul class="filas">${comidas.filter(c => c.n).map(({ m, h, n }) => `<li class="fila">${dibuja(h, MINI)}<span><b>${esc(M.nombrePlato(h))}</b><small>${M.NOMBRE_MOMENTO[m]}${cap(h)}, ${miles(n[0])} kcal</small><small>${Math.round(n[1])} g de proteína, ${Math.round(n[2])} de hidratos y ${Math.round(n[3])} de grasa</small></span></li>`).join('')}</ul></section>
    ${fuera.length ? `<p class="suave">No cuenta ${esc(junta(fuera))}: ese día no ${p.id === yo().id ? 'comes' : 'come'} eso en casa.</p>` : ''}` : `<p class="suave">Ese día no ${p.id === yo().id ? 'comes' : 'come'} nada de este menú en casa.</p>`}
    <p class="suave peq">Son valores aproximados, calculados con la ración de cada uno. No cuentan la sal, las especias ni lo que se come fuera: eso se apunta en el contador.</p>`, '', () => pMacros(l, dia, q));
}

const aNormal = (m, j) => `<button type="button" class="b sec" data-a="normal" ${j}>${m === 'M' ? 'Prefiero una merienda normal' : 'Prefiero un plato normal'}</button>`;
// «normal»: en lugar de un capricho, un plato de los de siempre
async function pNoApetece(dia, m, p, normal = false, todos = false) {
  const s = semDe(), h = H(s.dias[dia], m, p), c = s.compra.veces > 0, j = juega(dia, m, p), varios = familia() && M.compartido(m);
  const q = M.compartido(m) ? null : p, vez = ++nPlato, titulo = varios ? '¿Qué os apetece más?' : '¿Qué te apetece más?';
  abre(titulo, `<div data-vez="${vez}" class="espera" aria-busy="true"><p class="suave">Buscando platos…</p></div>`);
  const xs = await calcula('alternativas', { e, lunes: s.lunes, dia, m, est: '', p: q, que: normal ? 'normal' : '' }, () => M.alternativas(e, cat, s, dia, m, '', q, normal ? 'normal' : '').map(({ r, subs, faltan }) => ({ id: r.id, subs, faltan }))).catch(() => []);
  if (!$(`[data-vez="${vez}"]`, panel) || !panel.open) return; // se ha cerrado mientras tanto
  let alts = xs.map(x => ({ ...x, r: POR_ID[x.id] })); const con = alts.filter(a => !a.faltan.length);
  if (c && con.length) alts = con;
  const cap = M.esCapricho(h), cosa = cap && !normal ? 'capricho' : 'plato', n = todos ? 40 : 3;
  abre(titulo, `<p class="suave">${!alts.length ? `No hay más ${cosa}s con ${varios ? 'los gustos de todos' : 'tus gustos'}.` : c ? con.length ? 'Todo esto sale con lo que tienes en casa, sin tocar los platos de los demás días.' : `Con lo que hay libre en casa no sale otro ${cosa} completo. A estos les falta algo.` : 'Aún no has comprado, así que la lista se ajusta sola.'}${varios && alts.length ? ` Solo salen ${cosa}s que pueden comer todos los que comen ese día.` : ''}</p><ul class="filas">${alts.slice(0, n).map(a => `<li><button type="button" class="fila" data-a="elige" data-cierra="1" data-r="${a.r.id}" ${j}>${dibuja(deAlt(a))}<span><b>${esc(M.nombrePlato(deAlt(a)))}</b><small>${a.r.cap ? 'Capricho, ' : ''}${a.r.min} min${a.faltan.length ? `. Falta ${esc(a.faltan.map(k => minus(ALIMENTOS[k].nombre)).join(', '))}` : ''}</small></span></button></li>`).join('')}</ul><div class="botones">${normal ? `${alts.length > n ? `<button type="button" class="b sec" data-a="normal" data-todos="1" ${j}>Ver más opciones</button>` : ''}<button type="button" class="b sec" data-a="noapetece" ${j}>Volver a los caprichos</button>` : `<button type="button" class="b sec" data-a="plato" ${j}>Ver más opciones</button>${cap ? aNormal(m, j) : ''}`}${varios ? (h.no[yo().id] ? '' : `<button type="button" class="b sec" data-a="quien" data-q="${yo().id}" data-cierra="1" ${j}>Al final como fuera</button>`) : `<button type="button" class="b sec" data-a="fuera" ${j}>Al final como fuera</button>`}</div>`);
}
function pIngrediente(dia, m, k, p) {
  const s = semDe(), h = H(s.dias[dia], m, p), lib = M.libre(e, s, h), eq = M.equivalentes(gente(h, m, p), k, Object.keys(h.ing));
  abre(`Cambiar ${minus(ALIMENTOS[k].nombre)}`, `<p class="suave">Las cantidades se ajustan para que el día siga cuadrando${familia() && M.compartido(m) ? ' para cada uno' : ''}.</p><ul class="filas">${eq.map(x => `<li><button type="button" class="fila" data-a="sustituye" data-k="${k}" data-k2="${x}" ${juega(dia, m, p)}>${fi(x)}<span><b>${esc(ALIMENTOS[x].nombre)}</b><small>${lib[x] ? `Tienes ${M.cantidad(x, lib[x])}` : 'Se añadirá a la lista'}</small></span></button></li>`).join('')}</ul>`);
}

function pProducto(k, l) {
  const s = semana(l), x = M.lista(e, cat, s).find(i => i.k === k); if (!x) return cierra();
  const P = cat.productos[x.id], a = ALIMENTOS[k], re = () => pProducto(k, l);
  if (!P) {
    const eq = M.equivalentes(e.personas, k);
    return abre(a.nombre, `<p>No queda ninguna opción de ${esc(minus(a.nombre))}. ${eq.length ? 'Elige con qué cambiarlo en los platos de la semana.' : 'Puedes cocinar sin ello o cambiar el plato desde la semana.'}</p><ul class="filas">${eq.map(q => `<li><button type="button" class="fila" data-a="cambiatodo" data-k="${k}" data-k2="${q}" data-l="${l}">${fi(q)}<span><b>${esc(ALIMENTOS[q].nombre)}</b></span></button></li>`).join('')}</ul><div class="botones"><button type="button" class="b sec" data-a="cambiar" data-k="${k}" data-l="${l}">Buscar otro producto</button><button type="button" class="b sec" data-a="omite" data-k="${k}" data-l="${l}">Cocinar sin ello</button><button type="button" class="b sec" data-a="sihay" data-k="${k}" data-l="${l}">Volver a la lista original</button></div>`, '', re);
  }
  const otros = cat.porAlimento[k].filter(id => id !== x.id), veto = s.compra.nohay[k] || [], usos = M.activos(s).filter(q => q.h.ing[k]);
  const max = [45, 35, 10, 10], nom = ['Perfil nutricional', 'Ingredientes y procesado', 'Micronutrientes', 'Origen y etiqueta'];
  abre(P.n, `${cat.fuera[x.id] ? `<p class="nota-b">${SINTIENDA} de Mercadona. Puede que quede en tu supermercado; si no, cámbialo por otro.</p>` : ''}${foto(P, k, 'grande')}<p style="text-align:center"><b style="font-size:20px">${formato(k, P, x.n)}</b><br><span class="suave">${eur(x.coste)}${x.n > 1 && P.p ? ` (${eur(P.p)} cada uno)` : ''}</span></p><div class="botones centro"><button type="button" class="b sec" data-a="cambiar" data-k="${k}" data-l="${l}">${ico('cambia')}Cambiar por otro</button></div>${codigo(P)}
  ${P.nota ? `<section><h3>Por qué este</h3><p>${P.nota} puntos sobre 100${x.id === cat.porAlimento[k][0] && otros.length ? cat.porAlimento[k].some(id => cat.fuera[id]) ? ', el mejor de los que hay ahora' : `, el mejor de los ${otros.length + 1} que comparamos` : ''}.${P.datos === 'estimados' ? ' La nutrición se estima: es un alimento sin transformar y no varía apenas entre marcas.' : P.datos === 'parciales' ? ' Faltan datos nutricionales fiables, así que la nota pesa más los ingredientes.' : ''}</p>
  <ul class="razones" style="margin:10px 0">${P.mas.map(t => `<li>${ico('ok')}${esc(t)}</li>`).join('')}${P.menos.map(t => `<li class="no">${ico('cerrar')}${esc(t)}</li>`).join('')}</ul>
  <ul class="puntos">${P.partes.map((v, i) => `<li><span>${nom[i]}</span><span>${v} de ${max[i]}</span><div class="progreso"><i style="transform:scaleX(${v / max[i]})"></i></div></li>`).join('')}</ul></section>` : `<section><h3>Lo has elegido tú</h3><p>En lugar de ${esc(cat.productos[cat.porAlimento[k][0]].n)}. De este producto no hay nota de calidad. En los platos sigue saliendo como ${esc(minus(a.nombre))}.</p></section>`}
  <section><h3>Para qué es</h3><p>${esc([...new Set(usos.map(q => `${minus(M.DIAS[q.dia])}: ${minus(M.nombrePlato(q.h))}`))].join('; '))}.${x.sobra > M.gramos(cat, k, x.id) * .15 ? ` Sobrarán unos ${M.cantidad(k, x.sobra)}, que se descuentan de la próxima compra.` : ''}</p></section>
  ${otros.length ? `<section><h3>Otras opciones</h3><ul class="filas">${otros.map(id => { const q = cat.productos[id], n = M.envases(x.falta, q.g, k); return `<li><button type="button" class="fila" data-a="eligeprod" data-k="${k}" data-id="${id}" data-l="${l}">${foto(q, k)}<span><b>${esc(q.n)}</b><small>${veto.includes(id) ? 'Has dicho que no hay' : cat.fuera[id] ? SINTIENDA : `${formato(k, q, n)}, ${eur(n * q.p)}`}</small></span><span class="nt" style="flex:none" aria-label="${q.nota} puntos">${q.nota}</span></button></li>`; }).join('')}</ul></section>` : ''}`,
  `<button type="button" class="b sec" data-a="nohay" data-k="${k}" data-l="${l}">No hay</button><button type="button" class="b" data-a="cogido" data-k="${k}" data-l="${l}">Lo tengo</button>`, re);
}

// ——— Pregunta semanal
// Quién come fuera cada día: lo de siempre de cada uno, o lo que ya tiene la semana
const noDe = (s, ini) => Object.fromEntries(e.personas.map(x => [x.id, s ? Object.fromEntries(s.dias.flatMap((d, i) => ['C', 'N'].filter(m => i >= ini && d[m].no[x.id] && !d[m].fuera).map(m => [i + m, 1]))) : x.fuera]));
const noHabitual = () => { const no = {}; for (const x of e.personas) for (const k in x.fuera) (no[k] ??= {})[x.id] = 1; return no; };
function pPausa() {
  const p = pausa(), f = familia();
  abre(p ? 'En pausa' : 'Poner en pausa', `<form id="fpausa" novalidate style="display:grid;gap:20px"><p class="suave">No se cuenta lo que ${f ? 'coméis' : 'comes'}, no se gasta la despensa y no hay nada que planificar. Tu menú y tu historial se quedan como están.${f ? ' La pausa es para toda la familia.' : ''}</p>
  <div class="campo"><label for="fvuelta">¿Qué día ${f ? 'volvéis' : 'vuelves'}?</label><input id="fvuelta" name="h" type="date" min="${M.sumaDias(hoy(), 1)}" max="${M.sumaDias(hoy(), 365)}" value="${p?.h || ''}" aria-describedby="dvuelta ferr"><p class="error" id="ferr" role="alert"></p><p class="suave" id="dvuelta">Ese día sigue sola. Si aún no lo sabes, déjalo vacío y la reanudas tú.</p></div></form>`,
  `${p ? '<button type="button" class="b sec" data-a="reanudar">Reanudar hoy</button>' : ''}<button type="submit" form="fpausa" class="b">${p ? 'Guardar' : 'Pausar'}</button>`);
}
function pPlanificar(l) {
  const ini = iniDe(l), u = e.ultima || { modo: 'normal', sel: {}, quierePrep: false }, s = semana(l), varios = familia();
  const act = s ? { tope: s.tope, modo: s.modo, quierePrep: s.quierePrep, sel: Object.fromEntries(s.dias.flatMap((d, i) => ['C', 'N'].map(m => [i + m, i < ini ? '' : d[m].fuera && (!varios || e.personas.some(x => !d[m].no[x.id])) ? 'fuera' : d[m].fuera ? '' : d[m].est]).filter(x => x[1]))) } : u;
  const ops = [['', 'En casa'], ['fuera', varios ? 'Nadie en casa' : 'Como fuera'], ...Object.entries(ESTILOS)], no = varios ? noDe(s, ini) : {};
  // Si en la semana guardada no comía nadie, ese hueco sale como «Nadie en casa»
  if (s && varios) s.dias.forEach((d, i) => ['C', 'N'].forEach(m => { if (i >= ini && d[m].fuera && e.personas.every(x => d[m].no[x.id])) { act.sel[i + m] = 'fuera'; for (const x of e.personas) delete no[x.id][i + m]; } }));
  abre(s ? 'Cambiar la semana' : `Semana del ${dm(l)}`, `<form id="fplan" data-l="${l}" style="display:grid;gap:26px">
  ${s?.compra.veces ? '<p class="nota-b">Esta semana ya está comprada. El menú nuevo aprovechará lo que tienes y la lista pedirá lo que falte.</p>' : ''}
  <fieldset class="op alto"><legend>¿Qué semana quieres?</legend>${[['barata', 'Barata y sencilla', 'Más legumbre, huevo y ave. Los productos siguen siendo los mejores de su tipo'], ['normal', 'Normal', 'Equilibrio entre precio, tiempo y variedad'], ['disfrutar', 'Para disfrutar', 'Platos más elaborados, sin mirar tanto el precio']].map(([k, n, d]) => `<label><input type="radio" name="modo" value="${k}" ${act.modo === k ? 'checked' : ''}>${n}<small>${d}</small></label>`).join('')}</fieldset>
  <div class="campo"><label for="ftope">Tope de gasto de la semana</label><span class="u"><input id="ftope" name="tope" inputmode="numeric" autocomplete="off" maxlength="6" enterkeyhint="done" placeholder="Sin tope" value="${act.tope || ''}" aria-describedby="dtope ferr"><i>€</i></span><p class="error" id="ferr" role="alert"></p><p class="suave" id="dtope">El menú se hace para que la lista no lo pase. Las calorías y los macros cuadran igual.${s && !s.compra.veces && M.gasto(e, cat, s) ? ` La lista de ahora son unos ${eur(M.gasto(e, cat, s) + M.gastoExtra(e, cat))}.` : ''}</p></div>
  <fieldset style="border:0;padding:0;min-width:0"><legend style="padding:0;margin-bottom:8px"><h3>¿Qué días son distintos?</h3></legend><div class="rejilla"><span></span><b>Comida</b><b>Cena</b>${M.DIAS.map((d, i) => i < ini ? '' : `<b>${d}</b>${['C', 'N'].map(m => `<select name="s${i}${m}" class="${act.sel[i + m] ? 'puesto' : ''}" aria-label="${m === 'C' ? 'Comida' : 'Cena'} del ${minus(d)}">${ops.map(([v, n]) => `<option value="${v}" ${(act.sel[i + m] || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`).join('')}`).join('')}</div></fieldset>
  ${varios ? `<section><h3>¿Quién come en casa?</h3><p class="suave" style="margin-bottom:6px">Sale de lo que suele hacer cada uno. Lo que cambies aquí vale solo para esta semana.</p>${e.personas.map(x => `<details class="plega"><summary>${esc(nombre(x))}<small>${textoHorario(x, no[x.id])}</small></summary>${dHorario(no[x.id], ini, x.id)}</details>`).join('')}</section>` : ''}
  ${dEntrenos(yo().perfil.entrenos, varios ? '¿Qué días entrenas tú?' : undefined)}
  <fieldset class="op"><legend>¿Metemos algún plato preparado?</legend>${[['', 'No hace falta'], ['1', 'Sí, uno o dos']].map(([v, n]) => `<label><input type="radio" name="prep" value="${v}" ${!!v === !!act.quierePrep ? 'checked' : ''}>${n}</label>`).join('')}</fieldset></form>`,
  '<button type="submit" form="fplan" class="b">Crear el menú</button>');
}
const dEntrenos = (en, t = '¿Qué días entrenas?') => `<fieldset class="op dias"><legend>${t}</legend>${M.DIAS.map((d, i) => `<label><input type="checkbox" name="e${i}" ${en[i] ? 'checked' : ''}><span aria-hidden="true">${'LMXJVSD'[i]}</span><span class="oculto">${d}</span></label>`).join('')}</fieldset>`;
// ——— Cálculos largos, en otro hilo (calculo.js). Si el móvil no puede, se hacen aquí
let hilo = null, sinHilo = false, nCalc = 0; const esperan = new Map();
function abreHilo() {
  if (hilo || sinHilo) return hilo;
  try {
    hilo = new Worker('calculo.js', { type: 'module' });
    hilo.onmessage = ({ data }) => { const f = esperan.get(data.n); esperan.delete(data.n); f?.(data); };
    hilo.onerror = () => { sinHilo = true; hilo = null; for (const f of esperan.values()) f(null); esperan.clear(); };
  } catch { sinHilo = true; }
  return hilo;
}
async function calcula(op, datos, aqui) {
  if (abreHilo()) {
    const n = ++nCalc, r = await new Promise(ok => { esperan.set(n, ok); setTimeout(() => { if (esperan.delete(n)) ok(null); }, datos.opc?.tope ? 60000 : 12000); hilo.postMessage({ n, op, datos: JSON.parse(JSON.stringify(datos)) }); });
    if (r?.mal) throw new Error(r.mal); if (r) return r.bien;
  }
  await new Promise(ok => setTimeout(ok, 30)); // que se vea el botón cambiar antes de calcular
  return aqui();
}
// Mientras se crea el menú no se puede cerrar ni tocar nada más: nadie cambia los datos a mitad
let haciendo = false;
async function mientras(boton, fn) {
  const t = boton.innerHTML, dentro = boton.closest('dialog') || app; haciendo = true; boton.innerHTML = 'Creando el menú…'; boton.setAttribute('aria-busy', 'true'); dentro.inert = true;
  try { return await fn(); } finally { haciendo = false; dentro.inert = false; boton.innerHTML = t; boton.removeAttribute('aria-busy'); }
}
async function creaSemana(l, opc) {
  if (l === lunesHoy()) M.ponerAlDia(e, hoy());
  const vieja = semana(l), inicio = iniDe(l);
  const o = { no: noHabitual(), ...opc, inicio, vuelta: vieja ? vieja.vuelta + 1 : 0 }, s = await calcula('planificar', { e, lunes: l, opc: o }, () => M.planificar(e, cat, l, o));
  if (vieja) { // lo ya comido se conserva
    s.compra.veces = 0;
    vieja.dias.forEach((d, i) => M.MOMENTOS.forEach(m => {
      if (M.compartido(m)) { if (d[m].hecho || i < inicio) s.dias[i][m] = d[m]; }
      else for (const [q, h] of Object.entries(d[m])) if (s.dias[i][m][q] && (h.hecho || i < inicio)) s.dias[i][m][q] = h;
    }));
    s.inicio = l > hoy() ? inicio : Math.min(vieja.inicio, inicio); M.ajustar(e, cat, s);
  }
  e.semanas[l] = s;
  for (const k of Object.keys(e.semanas).sort().slice(0, -8)) delete e.semanas[k];
}

// ——— Datos, objetivo y gustos (los mismos formularios para empezar y para editar)
const fNombre = (v, propio) => `<div class="campo"><label for="fnombre">${propio ? 'Tu nombre' : 'Nombre'}</label><input id="fnombre" name="nombre" autocomplete="${propio ? 'given-name' : 'off'}" autocapitalize="words" maxlength="24" enterkeyhint="next" value="${esc(v || '')}"></div>`;
// Con peso y altura, o una ración sencilla para quien no quiere pesarse
const fDatos = (p, conSimple, propio = true) => `${conSimple ? `<fieldset class="op alto modo"><legend>¿Cómo ${propio ? 'calculamos tu ración' : 'calculamos su ración'}?</legend><label><input type="radio" name="modo" value="" ${p.simple ? '' : 'checked'}>Con peso y altura<small>Más exacta, y con objetivo: perder grasa, ganar músculo o mantener${propio ? 'te' : 'se'}</small></label>${[['p', 'Para quien come poco'], ['n', 'Lo habitual para la edad y el sexo'], ['g', 'Para quien come mucho o se mueve mucho']].map(([v, t]) => `<label><input type="radio" name="modo" value="${v}" ${p.simple === v ? 'checked' : ''}>Ración ${RACION[v]}, sin pesar<small>${t}</small></label>`).join('')}</fieldset>${p.simple ? p.previo ? `<p class="suave">${propio ? 'Tu' : 'Su'} historial de peso y ${propio ? 'tu' : 'su'} objetivo de antes siguen guardados. Vuelven al elegir «Con peso y altura».</p>` : '' : p.pesos?.length ? `<p class="suave">Si eliges una ración sin pesar, el historial de peso y el objetivo dejan de usarse, pero no se borran: vuelven al elegir otra vez «Con peso y altura».</p>` : ''}` : ''}
<fieldset class="op"><legend>Sexo</legend>${[['h', 'Hombre'], ['m', 'Mujer'], ['x', 'Prefiero no decirlo']].map(([v, n]) => `<label><input type="radio" name="sexo" value="${v}" required ${p.sexo === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>
<div class="campos">${[['edad', 'Edad', 'años', 'numeric'], ['altura', 'Altura', 'cm', 'numeric'], ['peso', 'Peso', 'kg', 'decimal']].map(([k, n, u, im]) => `<div class="campo ${k === 'edad' ? '' : 'exacto'}"><label for="f${k}">${n}</label><span class="u"><input id="f${k}" name="${k}" inputmode="${im}" autocomplete="off" enterkeyhint="next" value="${String(p[k] || p.previo?.[k] || '').replace('.', ',')}"><i>${u}</i></span></div>`).join('')}</div><p class="error" id="ferr" role="alert"></p>`;
const fDieta = pideMacros;
const fObjetivo = (p, propio = true) => p.simple ? `${fDieta(p, propio)}<div class="previa" id="previa" aria-live="polite">${previa(p)}</div>` : `<fieldset class="op alto"><legend>¿Qué ${propio ? 'buscas' : 'busca'}?</legend>${Object.entries(OBJ).map(([v, n]) => `<label><input type="radio" name="objetivo" value="${v}" ${p.objetivo === v ? 'checked' : ''}>${v === 'mantener' && !propio ? 'Mantenerse' : n}</label>`).join('')}</fieldset>
${['perder', 'ganar'].map(o => `<div class="campo mando ritmo-${o}">${mandoRitmo(o, ritmoDe(p, o), p.peso, 'pct-' + o)}<div class="cifras">${cifrasDe(conRitmo(p, o, ritmoDe(p, o)), propio)}</div></div>`).join('')}
${fDieta(p, propio)}
<fieldset class="op alto"><legend>Sin contar los entrenos, ${propio ? 'tu' : 'su'} día a día</legend>${Object.entries(ACT).map(([v, n]) => `<label><input type="radio" name="actividad" value="${v}" ${p.actividad === v ? 'checked' : ''}>${propio ? n : n.replace('Me muevo', 'Se mueve')}</label>`).join('')}</fieldset>${dEntrenos(p.entrenos, propio ? undefined : '¿Qué días entrena?')}
<fieldset class="op siEntrena"><legend>¿Qué ${propio ? 'entrenas' : 'entrena'}?</legend>${[['fuerza', 'Fuerza'], ['mixto', 'Fuerza y cardio'], ['cardio', 'Cardio o deporte']].map(([v, n]) => `<label><input type="radio" name="tipo" value="${v}" ${(p.tipo || 'fuerza') === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>
<fieldset class="op siEntrena"><legend>¿Cuánto dura cada entreno?</legend>${MINUTOS.map(v => `<label><input type="radio" name="minutos" value="${v}" ${(p.minutos || 60) === v ? 'checked' : ''}>${v < 60 ? `${v} min` : v === 60 ? '1 hora' : v === 90 ? 'Hora y media' : '2 horas'}</label>`).join('')}</fieldset>
<details class="plega" ${p.grasa ? 'open' : ''}><summary>Si ${propio ? 'sabes tu' : 'se sabe su'} porcentaje de grasa</summary><div class="campo"><label for="fgrasa">Grasa corporal</label><span class="u"><input id="fgrasa" name="grasa" inputmode="decimal" autocomplete="off" value="${p.grasa ? String(p.grasa).replace('.', ',') : ''}"><i>%</i></span><p class="suave" style="margin-top:6px">Afina el gasto y la proteína. Las básculas de casa se equivocan bastante: si no lo ${propio ? 'tienes' : 'tiene'} claro, déjalo vacío.</p></div></details><p class="error" id="gerr" role="alert"></p>
<div class="previa" id="previa" aria-live="polite">${previa(p)}</div>`;
const de = (...gs) => a => gs.includes(a.g);
const GRUPOS = [['Carne', a => a.pasillo === 1], ['Pescado y marisco', a => a.pasillo === 2 || de('blanco', 'azul', 'conserva', 'marisco', 'alga')(a)], ['Embutido y fiambre', de('fiambre', 'curado', 'chorizo', 'panceta', 'embutido', 'sobrasada', 'pate')],
  ['Quesos', a => a.pasillo === 3], ['Huevos, lácteos y bebidas vegetales', de('huevo', 'claras', 'codorniz', 'yogur', 'cuajada', 'leche', 'nata', 'mantequilla')], ['Legumbres y proteína vegetal', de('legumbre', 'vegetal', 'sojatex', 'altramuz', 'burgerveg')],
  ['Verduras y hortalizas', de('verdura', 'hoja', 'tuberculo', 'sofrito', 'ajo', 'ajete', 'grasa', 'apio', 'rabanito', 'endivia', 'padron', 'mazorca', 'machoplatano', 'haba', 'esparragoblanco', 'palmito', 'chucrut')], ['Fruta', de('fruta', 'granada', 'limon', 'datil', 'pasa')],
  ['Frutos secos y semillas', a => de('fruto', 'semilla', 'chia', 'castana')(a) && a.nombre !== 'Chocolate negro'], ['Arroz, pasta y cereales', de('cereal', 'rellena', 'avena', 'copos', 'polenta', 'harina', 'harinagarbanzo')], ['Pan y masas', a => a.pasillo === 5 && !de('bolleria', 'preparado')(a)],
  ['Especias, hierbas y sabores', a => a.sabor], ['Salsas y para untar', de('aceite', 'aceitecoco', 'soja', 'coco', 'caldo', 'tomatetri', 'tomatefrito', 'tomateseco', 'pesto', 'salsamexicana', 'mayonesa', 'ketchup', 'barbacoa', 'teriyaki', 'guacamole', 'tzatziki', 'aceituna', 'mermelada', 'miel')], ['Platos preparados', a => a.g === 'preparado'], ['Dulces y otros', () => true]];
// Cada alimento, en el primer grupo que le va, por orden alfabético
const EN_GRUPO = (() => { const ya = new Set(); return GRUPOS.map(([, f]) => Object.keys(ALIMENTOS).filter(k => !ya.has(k) && f(ALIMENTOS[k]) && ya.add(k)).sort((a, b) => ALIMENTOS[a].nombre.localeCompare(ALIMENTOS[b].nombre, 'es'))); })();
// Cinco niveles. «Nunca» no sale cuando esa persona come en casa; «Poco», como mucho una vez a la semana.
const NIV = ['Nunca', 'Poco', 'Normal', 'Me gusta', 'Mucho'];
let editando = null; // de quién son los gustos que se están marcando
const explicaGustos = propio => `<ul class="leyenda"><li><b>Nunca</b>: ${propio ? 'no lo comes' : 'no lo come'}. No sale cuando ${propio ? 'comes' : 'come'} en casa.</li><li><b>Poco</b>: no ${propio ? 'te' : 'le'} gusta. ${familia() ? `Sale para los demás los días que ${propio ? 'comes' : 'come'} fuera` : 'Sale como mucho una vez a la semana'}.</li><li><b>Mucho</b>: ${propio ? 'te' : 'le'} encanta. Sale más a menudo.</li></ul><p class="suave">Si es solo un acompañante, el plato se queda y se cambia por otro que ${propio ? 'te' : 'le'} guste.</p>`;
// Son más de 300: cada grupo se dibuja al abrirlo, y el buscador va directo
const fGusto = (q, k) => { const n = esc(ALIMENTOS[k].nombre); return `<fieldset class="gusto"><legend class="oculto">${n}</legend>${fi(k)}<b aria-hidden="true">${n}</b><div class="niv">${NIV.map((t, v) => `<label class="n${v}"><input type="radio" name="g-${k}" data-c="gusto" data-k="${k}" value="${v}" ${(q.gustos[k] ?? 2) === v ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>`; };
const marcadosEn = (q, i) => { const n = EN_GRUPO[i].filter(k => q.gustos[k] !== undefined).length; return n ? `${n} de ${EN_GRUPO[i].length} marcados` : `${EN_GRUPO[i].length} alimentos`; };
const fGustos = q => { editando = q; return `<div class="campo"><label for="qgusto">Busca un alimento</label><input id="qgusto" type="search" maxlength="40" autocomplete="off" enterkeyhint="search" placeholder="Por ejemplo, garbanzos"></div><div id="rgusto" aria-live="polite"></div><div id="ggustos">${GRUPOS.map(([n], i) => `<details class="grupo" data-g="${i}"><summary><span>${n}<small>${marcadosEn(q, i)}</small></span></summary><div></div></details>`).join('')}</div>`; };
document.addEventListener('toggle', ev => { // al abrir se dibuja con lo último; al cerrar se vacía
  const t = ev.target; if (!t.matches?.('details[data-g]') || !editando) return;
  t.lastElementChild.innerHTML = t.open ? EN_GRUPO[t.dataset.g].map(k => fGusto(editando, k)).join('') : '';
}, true);
const cuentaGustos = () => document.querySelectorAll('details[data-g]').forEach(x => { $('small', x).textContent = marcadosEn(editando, x.dataset.g); });
document.addEventListener('input', ev => {
  if (ev.target.id !== 'qgusto') return;
  const v = ev.target.value.trim(), xs = v ? M.buscaAlimentos(v) : [];
  document.querySelectorAll('details[data-g]').forEach(x => { x.open = false; }); $('#ggustos').hidden = !!v;
  $('#rgusto').innerHTML = !v ? '' : xs.length ? xs.map(k => fGusto(editando, k)).join('') : '<p class="suave">No hay ningún alimento con ese nombre. Prueba con otra palabra.</p>';
});
function leeDatos(f) {
  const d = new FormData(f), n = k => Number(String(d.get(k) ?? '').replace(',', '.')), simple = d.get('modo') || '';
  const r = { sexo: d.get('sexo'), edad: Math.round(n('edad')), altura: Math.round(n('altura')), peso: Math.round(n('peso') * 10) / 10 };
  const nom = d.has('nombre') ? String(d.get('nombre')).replace(/\s+/g, ' ').trim().slice(0, 24) : null;
  const mal = nom === '' ? ['nombre', 'Escribe un nombre. Sirve para saber de quién es cada ración.'] : !r.sexo ? ['sexo', 'Elige una opción de sexo. Cambia el cálculo de energía.'] : !(r.edad >= 14 && r.edad <= 100) ? ['edad', 'Escribe una edad entre 14 y 100 años.'] : simple ? null : !(r.altura >= 120 && r.altura <= 230) ? ['altura', 'Escribe la altura en centímetros, por ejemplo 175.'] : !(r.peso >= 35 && r.peso <= 250) ? ['peso', 'Escribe el peso en kilos, entre 35 y 250.'] : null;
  $('#ferr').textContent = mal ? mal[1] : ''; if (mal) { f.elements[mal[0]].focus?.(); return null; }
  return { nombre: nom, simple, ...r };
}
// Pasa los datos del formulario al perfil, con o sin peso
// Lo privado de quien se ha quitado se borra cuando ya no se puede deshacer
const limpiaQuitados = () => V.borraQuitados(id => !!M.personaDe(e, id));
function aplicaDatos(x, r) {
  let p = x.perfil || {}; const en = p.entrenos || [0, 0, 0, 0, 0, 0, 0];
  // Quien pasa a una ración sin pesar no pierde su peso ni su objetivo: quedan en «previo» y vuelven si se vuelve a pesar
  const previo = p.simple ? p.previo : p.pesos?.length ? p : null; if (p.simple && !r.simple && previo) p = { ...previo, actividad: p.actividad || previo.actividad, ...(p.dieta ? { dieta: p.dieta } : {}), ...(p.prot ? { prot: p.prot } : {}) };
  if (r.nombre != null) x.nombre = r.nombre;
  if (r.simple) x.perfil = { simple: r.simple, sexo: r.sexo, edad: r.edad, actividad: p.actividad || 'media', entrenos: en, pesos: [], ...(p.dieta ? { dieta: p.dieta } : {}), ...(p.prot ? { prot: p.prot } : {}), ...(previo ? { previo } : {}) };
  else { x.perfil = { sexo: r.sexo, edad: r.edad, altura: r.altura, peso: r.peso, objetivo: p.objetivo || 'mantener', actividad: p.actividad || 'media', entrenos: en, pesos: p.pesos || [], ...Object.fromEntries(['ritmo', 'tipo', 'minutos', 'dieta', 'grasa', 'gasto', 'revisa', 'pct', 'meta', 'prog', 'mio', 'prot', 'suelo', 'rep'].filter(k => p[k]).map(k => [k, p[k]])) }; if (r.peso !== p.peso || !x.perfil.pesos.length) apuntaPeso(x.perfil); }
}
function apuntaPeso(p) { const f = hoy(), u = p.pesos.at(-1); if (u?.f === f) u.kg = p.peso; else if (!u || u.kg !== p.peso) p.pesos.push({ f, kg: p.peso }); }
const leeObj = f => {
  const d = new FormData(f), objetivo = d.get('objetivo'); const come = { ...(d.get('dieta') ? { dieta: d.get('dieta') } : {}), ...(d.get('prot') ? { prot: d.get('prot') } : {}) }; if (!objetivo) return come; const grasa = Number(String(d.get('grasa') ?? '').replace(',', '.')) || 0;
  return { objetivo, actividad: d.get('actividad'), entrenos: M.DIAS.map((_, i) => d.has('e' + i) ? 1 : 0), pct: Number(d.get('pct-' + objetivo)) || 0, tipo: d.get('tipo') || 'fuerza', minutos: +d.get('minutos') || 60, ...come, grasa: grasa >= 3 && grasa <= 60 ? grasa : 0 };
};
const malObj = f => { if (!f.elements.grasa) return false; const v = String(new FormData(f).get('grasa') ?? '').trim(), n = Number(v.replace(',', '.')), mal = v !== '' && !(n >= 3 && n <= 60); $('#gerr', f).textContent = mal ? 'Escribe un porcentaje entre 3 y 60, o déjalo vacío.' : ''; if (mal) { f.elements.grasa.closest('details').open = true; f.elements.grasa.focus(); } return mal; };
// Lo elegido en el formulario, puesto en el perfil: el ritmo manda sobre las calorías
const ponObj = (p, { pct, ...r }) => { if (!r.objetivo) return { ...p, ...r }; const x = { ...conRitmo(p, r.objetivo, pct), ...r }; if (r.objetivo !== p.objetivo) delete x.meta; if (x.prog && (r.dieta || r.prot)) { delete x.prog; delete x.mio; } return x; };
// Los números, según se va eligiendo
const previa = p => { const o = M.objetivos(p), g = Math.round(Math.abs(o.ritmo) * 100) * 10; return `<p class="kcal"><small>Cada día, de media</small><b>${miles(o.kcal)}</b> kcal</p><p>${miles(o.prot)} g de proteína, ${miles(o.hid)} de hidratos y ${miles(o.grasa)} de grasa.</p><p class="suave">${p.simple ? 'Las calorías no cambian, solo el reparto' : g < 20 ? 'Para mantener el peso' : `Para ${o.ritmo < 0 ? 'bajar' : 'subir'} unos ${miles(g)} g a la semana`}. Las calorías son un tope.</p>${o.avisos.map(a => `<p><b>${esc(a)}</b></p>`).join('')}`; };
const verPrevia = ev => { const f = ev.target.form, c = f && $('#previa', f); if (!c) return; const p = f.id === 'fobj' ? persona(f.dataset.q)?.perfil : alta.perfil; if (!p) return; const x = ponObj(p, leeObj(f)); c.innerHTML = previa(x); ponGramos(f, x); const m = $('.ritmo-' + x.objetivo, f); if (m) { mueveRitmo($('input', m), x.objetivo, ritmoDe(x), x.peso); $('.cifras', m).innerHTML = cifrasDe({ ...x, antes: p.prog }, f.id !== 'fobj' || f.dataset.q === yo().id); } };
document.addEventListener('input', verPrevia);
// Al cambiar el perfil se recalculan las raciones que aún no están compradas
function recalcula() { const r = { si: 0, no: 0 }; for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) { if (s.compra.veces) r.no++; else { M.racionar(e, s); M.ajustar(e, cat, s); r.si++; } } return r; }
// «Objetivo guardado», y qué pasa con el menú: lo que ya está comprado no cambia
const conMenu = t => r => `${t}${r?.si ? r.no ? '. Cambian las raciones del menú sin comprar' : ' y raciones ajustadas' : r?.no ? '. El menú ya está comprado y no cambia' : ''}`;

// Empezar: quien abre la app por primera vez, o alguien que entra en una familia que ya la usa
let alta = M.nuevaPersona('', { sexo: '', objetivo: 'mantener', actividad: 'media', entrenos: [0, 0, 0, 0, 0, 0, 0], pesos: [] }), pasoAlta = 0;
function vAlta() {
  barra.hidden = true; document.title = 'Empezar | MyDiet'; enAlta = true;
  const entra = e.personas.length > 0, boton = (t, atras) => `<div class="botones"><button class="b" type="submit">${t}</button>${atras ? '<button class="b tx" type="button" data-a="altaatras">Atrás</button>' : ''}</div>`;
  app.innerHTML = [
    `<header class="alta">${marca}<h1>${entra ? 'Tus datos' : 'Tu menú y tu compra, resueltos'}</h1><p class="min">${entra ? 'Con ellos sale tu ración de cada plato. Tu familia también puede verlos.' : 'Dinos cómo eres y qué te gusta. Cada domingo tendrás la semana lista.'}</p></header>${entra ? '' : nube?.entrada() || ''}<form id="falta" novalidate style="display:grid;gap:22px">${fNombre(alta.nombre, true)}${fDatos(alta.perfil, entra)}${boton('Continuar')}</form>`,
    `<header><h1>${alta.perfil.simple ? 'Tu dieta' : 'Tu objetivo'}</h1><p class="suave">De aquí salen las calorías, la proteína, los hidratos y la grasa de cada día. El menú ya viene contado.</p></header><form id="falta" novalidate style="display:grid;gap:26px">${fObjetivo(alta.perfil)}${boton('Continuar', 1)}</form>`,
    `<header><h1>Tus gustos</h1><p class="suave">Marca lo que te encanta y lo que no quieres ver. El resto se queda en «Normal» y lo puedes cambiar cuando quieras.</p>${explicaGustos(true)}</header><form id="falta" class="fg">${fGustos(alta)}${boton(entra ? 'Entrar' : 'Crear mi primer menú', 1)}</form>`][pasoAlta];
  scrollTo(0, 0);
}

// ——— Cocinar paso a paso
let ck = null, vela = null, audio = null, trasCocina = null;
async function despierta() { try { vela = await navigator.wakeLock?.request('screen'); } catch {} }
let oculta = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { oculta = Date.now(); return; }
  if (ck) despierta(); if (!e?.personas.length) return;
  if (Date.now() - oculta > 3e4) nube?.despierta();
  if (pintado && pintado !== hoy() && panel.open && !$('form', panel)) cierra(); // el panel era de ayer
  pasaElDia(); if (!panel.open && !cocina.open && !enAlta) pinta();
});
function cocinar(dia, m, p, ya) { cierra(); ck = { dia, m, p, s: semDe(), i: -1, cr: {}, ...ya }; despierta(); trasCocina = sitio(app); pCocina(); cocina.showModal(); ck.t = setInterval(tictac, 500); }
// Por dónde vas y los cronómetros se guardan en este móvil: si la app se cierra a medias, al abrirla sigue ahí
const COCINA = 'mydiet.cocina';
const apuntaCocina = () => { try { if (ck) localStorage.setItem(COCINA, JSON.stringify({ l: ck.s.lunes, dia: ck.dia, m: ck.m, p: ck.p, r: H(ck.s.dias[ck.dia], ck.m, ck.p).r, i: ck.i, cr: ck.cr, t: Date.now() })); else localStorage.removeItem(COCINA); } catch {} };
function sigueCocinando() {
  let c = null; try { c = JSON.parse(localStorage.getItem(COCINA)); } catch {}
  const s = c && semana(c.l), d = s?.dias?.[c.dia], h = d && M.MOMENTOS.includes(c.m) && H(d, c.m, c.p);
  if (!h || h.r !== c.r || h.hecho || h.fuera || !(Date.now() - c.t < 6 * 36e5)) { try { localStorage.removeItem(COCINA); } catch {} return; }
  const n = M.pasosPlato(h).length, cr = {}; for (const [i, x] of Object.entries(c.cr || {})) if (+i < n && x?.fin > 0) cr[+i] = { fin: +x.fin, ...(x.son ? { son: 1 } : {}) };
  cocinar(c.dia, c.m, c.p, { s, i: Math.max(-1, Math.min(n - 1, Math.round(+c.i) || 0)), cr });
}
function pCocina() {
  const h = H(ck.s.dias[ck.dia], ck.m, ck.p), pasos = M.pasosPlato(h), bas = M.basicosPlato(h), n = pasos.length, ult = ck.i === n - 1;
  const rep = familia() && M.compartido(ck.m) ? M.reparto(e, h, ck.m) : [];
  const servir = rep.length > 1 && ult ? `<div class="servir"><h2>Al servir</h2><p class="suave">De todo lo cocinado, a cada uno:</p><ul class="cu">${rep.sort((a, b) => b.parte - a.parte).map(x => `<li>${cara(x.p)}<span>${esc(nombre(x.p))}<small class="suave" style="display:block">${esc(suParte(h, x))}</small></span><b>${Math.round(x.parte * 100)} %</b></li>`).join('')}</ul></div>` : '';
  const mins = ck.i >= 0 ? [...pasos[ck.i].matchAll(/\[\[(\d+)\]\]/g)].map(x => +x[1])[0] : 0;
  cocina.innerHTML = `<div class="top"><span>${ck.i < 0 ? esc(M.nombrePlato(h)) : `Paso ${ck.i + 1} de ${n}`}</span><button type="button" class="redondo" data-a="cierracocina" aria-label="Cerrar">${ico('cerrar')}</button></div>
  <div class="paso">${ck.i < 0 ? `<div><h1 tabindex="-1">Ten a mano</h1>${rep.length > 1 ? `<p class="suave">Para ${rep.length}: ${esc(junta(rep.map(x => nombre(x.p))))}</p>` : ''}<ul class="cu" style="margin-top:16px">${Object.entries(h.ing).filter(([k]) => k !== h.postre || POR_ID[h.r].ing.some(i => i.k === k)).map(([k, g]) => `<li>${fi(k, 'chica')}<span>${esc(ALIMENTOS[k].nombre)}</span><b>${M.cantidad(k, g)}</b></li>`).join('')}${bas ? `<li><span>${esc(bas.replace(/^./, c => c.toUpperCase()))}</span><b>al gusto</b></li>` : ''}</ul></div>` : `<p class="t" tabindex="-1">${paso(pasos[ck.i], h).replace(/ \(\d+ min\)/, '')}</p>${mins ? `<button type="button" class="b sec crono" data-a="crono" data-min="${mins}">${ico('reloj')}<span></span></button><p class="ojo">Deja MyDiet en pantalla: con el móvil bloqueado o en otra app no suena.</p>` : ''}${servir}`}
  <div id="otros" class="botones"></div></div>
  <div class="pie">${ck.i >= 0 ? '<button type="button" class="b sec" data-a="antes">Atrás</button>' : ''}<button type="button" class="b" data-a="${ult ? 'fincocina' : 'despues'}">${ck.i < 0 ? 'Empezar' : ult ? 'Terminar' : 'Siguiente'}</button></div>`;
  if (cocina.open) $('.t,h1', cocina).focus({ preventScroll: true });
  tictac(); apuntaCocina();
}
const mmss = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
function tictac() {
  if (!ck) return;
  const b = $('.crono', cocina), ahora = Date.now();
  for (const [i, c] of Object.entries(ck.cr)) if (!c.son && ahora >= c.fin) { c.son = 1; apuntaCocina(); suena(); const hace = Math.floor((ahora - c.fin) / 6e4); aviso(`Tiempo cumplido en el paso ${+i + 1}${hace ? `, hace ${hace} min` : ''}`, 'Vale', () => {}, 20000); }
  const txt = c => { const q = Math.ceil((c.fin - ahora) / 1000); return q > 0 ? `Quedan ${mmss(q)}` : 'Tiempo cumplido'; };
  if (b) { const c = ck.cr[ck.i]; b.lastElementChild.textContent = c ? txt(c) : `Contar ${b.dataset.min} min`; b.classList.toggle('fin', !!c && ahora >= c.fin); }
  const o = $('#otros', cocina); if (o) o.innerHTML = Object.entries(ck.cr).filter(([i, c]) => +i !== ck.i && ahora < c.fin).map(([i, c]) => `<span>Paso ${+i + 1}: ${txt(c).toLowerCase()}</span>`).join('');
}
function suena() { navigator.vibrate?.([300, 150, 300, 150, 300]); if (!audio) return; for (const t of [0, .35, .7]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .28); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .3); } }
cocina.addEventListener('click', () => { try { audio ??= new AudioContext(); audio.resume(); } catch {} }, true); // el móvil solo deja sonar después de un toque
cocina.addEventListener('close', () => acabaCocina());
function acabaCocina() { if (!ck) return; clearInterval(ck.t); ck = null; apuntaCocina(); vela?.release?.().catch(() => {}); vela = null; if (!panel.open) devuelve(trasCocina); recolocaAviso(); nube?.alCerrar(); }
cocina.addEventListener('cancel', ev => { if (ck && ck.i > 0) { ev.preventDefault(); ck.i--; pCocina(); } }); // el gesto de volver retrocede un paso

const textoFuera = r => {
  if (r.parcial) return 'Raciones ajustadas';
  if (r.movido) return `${POR_ID[r.movido.r].nombre} pasa a la ${r.movido.m === 'C' ? 'comida' : 'cena'} del ${minus(M.DIAS[r.movido.dia])}${r.guardado.length ? '. Lo demás queda guardado' : ''}`;
  if (!r.guardado.length) return 'Quitado del menú y de la lista';
  const c = r.guardado.filter(x => x.donde === 'congelador').map(x => minus(ALIMENTOS[x.k].nombre));
  return c.length ? `Comida guardada. Congela ${c.slice(0, 3).join(', ')}` : 'Comida guardada en la despensa';
};
function recibida(o) {
  const s = semana(o.f); if (!s && !o.extra.length) return aviso('Ese enlace es de una semana que ya no está en la app.');
  o = { ...o, ...M.sinGuardar(e, cat, s, o, hoy()) }; const ex = o.extra;
  if (!o.items.length && !ex.length) return aviso('Esa compra ya está guardada.');
  const items = o.items, total = items.length + ex.length;
  abre('Compra hecha', `<p>${total === 1 ? 'Ha llegado 1 producto marcado como comprado' : `Han llegado ${total} productos marcados como comprados`}${o.no.length ? ` y ${o.no.length} que no había` : ''}.</p>${o.no.length ? `<p>No había: ${esc(o.no.map(k => minus(ALIMENTOS[k].nombre)).join(', '))}. Seguirán en tu lista para que elijas con qué cambiarlos.</p>` : ''}${o.guardados ? `<p class="suave">${o.guardados === 1 ? 'Otro ya estaba guardado y no se suma' : `Otros ${o.guardados} ya estaban guardados y no se suman`} otra vez.</p>` : ''}<ul class="filas">${items.map(x => `<li class="fila">${foto(cat.productos[x.id], x.k)}<span><b>${esc(cat.productos[x.id].n)}</b><small>${formato(x.k, cat.productos[x.id], x.n)}</small></span></li>`).join('')}${ex.map(x => { const { P, k } = prodExtra(x); return `<li class="fila">${fotoExtra(P, k)}<span><b>${esc(x.t)}</b><small>${cuantoExtra(x, P, k)}${e.extra.some(y => M.mismoExtra(x, y)) ? '' : ', añadido por quien compra'}</small></span></li>`; }).join('')}</ul>`, '<button type="button" class="b" data-a="acepta">Guardar la compra</button>');
  $('[data-a=acepta]', panel).onclick = () => { cierra(); cambia(() => { const s = semana(o.f); if (s && items.length) M.comprado(e, cat, s, items, hoy()); M.comprarExtra(e, cat, ex, hoy()); if (s) for (const k of o.no) s.compra.nohay[k] = [...cat.porAlimento[k]]; }, 'Compra guardada en la despensa'); };
}

// Recuperar una copia lo cambia todo, y en familia, en todos los móviles: se enseña lo que trae y se pregunta antes
function pCopia(o, priv) {
  $('#aviso span')?.click(); // el aviso taparía el texto
  const dentro = nube?.activa(), sin = e.personas.filter(p => !M.personaDe(o, p.id)), ls = Object.keys(o.semanas).sort(), n = o.stock.length + o.otros.length;
  abre('¿Recuperar esta copia?', `<p>${dentro ? '<b>Se cambiará en los móviles de toda la familia.</b> ' : ''}El menú, la lista, la despensa y los gustos de ahora se sustituyen por los de la copia.</p>
  <ul class="leyenda"><li><b>Personas</b>: ${esc(junta(o.personas.map(p => p.nombre || 'Sin nombre')))}</li><li><b>Último menú</b>: ${ls.length ? `semana del ${dm(ls.at(-1))}` : 'ninguno'}</li><li><b>Despensa</b>: ${n === 1 ? '1 producto' : `${n} productos`}</li></ul>
  ${sin.length ? `<p class="nota-b">${sin.length === 1 ? `En la copia no está ${esc(nombre(sin[0]))}. Se borrarán sus datos y sus gustos.` : `En la copia no están ${esc(junta(sin.map(nombre)))}. Se borrarán sus datos y sus gustos.`}</p>` : ''}`,
  '<button type="button" class="b sec" data-a="cerrar">Cancelar</button><button type="button" class="b" data-x="si" style="background:var(--mal);color:var(--fondo)">Recuperar</button>');
  $('[data-x=si]', panel).onclick = () => { const antes = V.todo(); cierra(); cambia(() => { e = o; fijaPerfiles(); if (!M.personaDe(e, yoId)) ponYo(e.personas[0].id); if (priv) V.pon(priv); }, 'Copia recuperada', () => { if (priv) { V.pon(antes); pinta(); } }); };
}

// ——— Acciones
const A = {
  cerrar: cierra,
  plato: d => pPlato(+d.dia, d.m, d.p), vertodas: d => pPlato(+d.dia, d.m, d.p, true),
  noapetece: d => pNoApetece(+d.dia, d.m, d.p), normal: d => pNoApetece(+d.dia, d.m, d.p, true, !!d.todos), cambiaing: d => pIngrediente(+d.dia, d.m, d.k, d.p),
  elige: d => { const s = semDe(), dia = +d.dia; if (d.cierra) cierra(); cambia(() => { pone(s, dia, d.m, d.r, undefined, d.p); return M.nombrePlato(H(s.dias[dia], d.m, d.p)); }, n => `${n}${esRepetido(d.m) && !POR_ID[d.r].cap ? ', en todos esos días' : ''}`); if (panel.open) { pPlato(dia, d.m, d.p); $('.pcue', panel).scrollTop = 0; } },
  sustituye: d => { const s = semDe(), dia = +d.dia; const dias = diasIguales(s, dia, d.m, d.p); cambia(() => dias.forEach(i => { if (H(s.dias[i], d.m, d.p).ing[d.k]) M.sustituir(e, cat, s, i, d.m, d.k, d.k2, d.p); }), `Cambiado por ${minus(ALIMENTOS[d.k2].nombre)}`); pPlato(dia, d.m, d.p); },
  fuera: d => { const s = semDe(); cierra(); cambia(() => M.comerFuera(e, cat, s, +d.dia, d.m, hoy(), M.compartido(d.m) ? undefined : d.p), textoFuera); },
  // Un día que ya ha pasado no se planifica: se apunta lo que se comió
  vuelvo: d => { if (yaPaso(+d.dia)) return contador.abreEn(M.sumaDias(vista(), +d.dia), M.compartido(d.m) ? yo().id : d.p); if (familia() && M.compartido(d.m)) return pQuien(+d.dia, d.m); const s = semDe(); cambia(() => M.volverACasa(e, cat, s, +d.dia, d.m, d.p), 'Vuelves a comer en casa'); },
  quien: d => {
    const s = semDe(), dia = +d.dia, m = d.m, h = s.dias[dia][m], x = persona(d.q), sale = !(h.fuera || h.no[d.q]), propio = d.q === yo().id;
    if (d.cierra) cierra();
    cambia(() => sale ? M.comerFuera(e, cat, s, dia, m, hoy(), d.q) : M.volverACasa(e, cat, s, dia, m, d.q), r => sale ? `${propio ? 'Comes' : `${nombre(x)} come`} fuera. ${textoFuera(r)}` : `${propio ? 'Comes' : `${nombre(x)} come`} en casa`);
    if (panel.open) { const q = s.dias[dia][m]; if (q.r && !q.fuera) pPlato(dia, m); else pQuien(dia, m); $(`[data-a=quien][data-q="${d.q}"]`, panel)?.focus({ preventScroll: true }); }
  },
  persona: d => pPersona(d.q), nueva: pNueva, horario: d => pHorario(d.q),
  quitar: d => {
    const x = persona(d.q);
    abre(`Quitar a ${nombre(x)}`, '<p>Deja de contar en los menús desde hoy. Se borran sus datos y sus gustos, también las medidas, los pasos y las fotos que haya en este móvil.</p>', '<button type="button" class="b sec" data-a="cerrar">Cancelar</button><button type="button" class="b" data-x="si" style="background:var(--mal);color:var(--fondo)">Quitar</button>');
    $('[data-x=si]', panel).onclick = () => { cierra(); cambia(() => { e.personas = e.personas.filter(y => y.id !== x.id); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) M.quitarPersona(e, cat, s, x.id, l === lunesHoy() ? diaHoy() : 0); }, `${nombre(x)} ya no está en los menús`); V.porBorrar(x.id); setTimeout(limpiaQuitados, 20000); };
  },
  tema: d => { tema.elige(d.v); for (const x of app.querySelectorAll('[data-a=tema]')) x.setAttribute('aria-pressed', x.dataset.v === d.v); },
  irdia: d => { const x = $('#dia' + d.i, app) || $('.dia', app); x.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); x.firstElementChild.focus({ preventScroll: true }); },
  versem: d => { semVista = d.l; if (pest === 'semana') pinta(); else ir('semana'); },
  planificar: d => iniDe(d.l) > 6 ? aviso('Esa semana está en pausa.') : pPlanificar(d.l), pausa: () => pPausa(),
  reanudar: () => { if (panel.open) cierra(); semVista = null; cambia(() => M.reanudar(e, hoy()), 'Pausa terminada'); },
  verlista: d => { semVista = d.l; ir('lista'); }, cocinar: d => cocinar(+d.dia, d.m, d.p),
  macros: d => { const dentro = panel.open; pMacros(d.l, +d.i, d.q); if (dentro) $(`[data-a=macros][data-i="${d.i}"][data-q="${d.q}"][aria-pressed=true]`, panel)?.focus({ preventScroll: true }); },
  producto: d => pProducto(d.k, d.l),
  eligeprod: d => { const c = semana(d.l).compra; cambia(() => { c.elegidos[d.k] = d.id; c.nohay[d.k] = (c.nohay[d.k] || []).filter(x => x !== d.id); if (!c.veces) M.ajustar(e, cat, semana(d.l)); }, 'Producto cambiado'); pProducto(d.k, d.l); $('.pcue', panel).scrollTop = 0; },
  nohay: d => { const s = semana(d.l), x = M.lista(e, cat, s).find(i => i.k === d.k); cambia(() => { (s.compra.nohay[d.k] ??= []).push(x.id); delete s.compra.elegidos[d.k]; if (!s.compra.veces) M.ajustar(e, cat, s); }, () => { const y = M.lista(e, cat, s).find(i => i.k === d.k); return y?.id ? 'Aquí tienes la siguiente mejor opción' : 'No queda otra opción de este alimento'; }); pProducto(d.k, d.l); $('.pcue', panel).scrollTop = 0; },
  sihay: d => { cambia(() => { delete semana(d.l).compra.nohay[d.k]; }, 'Vuelve a estar en la lista'); pProducto(d.k, d.l); },
  mas: pMas, pegar: pPegar, extra: d => pExtra(+d.i),
  omite: d => { cierra(); cambia(() => { (semana(d.l).compra.omitidos ??= {})[d.k] = 1; }, 'Quitado de la lista de esta semana'); },
  cambiatodo: d => { cierra(); cambia(() => M.cambiarTodo(e, cat, semana(d.l), d.k, d.k2), `${ALIMENTOS[d.k2].nombre} en su lugar`); },
  cambiar: d => pCambiar({ k: d.k, l: d.l, i: d.i && +d.i }),
  cogido: d => { cierra(); cambia(() => { semana(d.l).compra.marcados[d.k] = 1; }); },
  enviar: async d => {
    const s = semana(d.l), i = s ? M.lista(e, cat, s).filter(x => x.id).map(x => [x.k, x.id, x.n]) : [];
    const r = await compartir('Lista de la compra', new URL(`lista.html#${M.enlace(d.l, i, [], e.extra)}`, location.href).href);
    if (r === 'copiado') aviso('Enlace copiado. Pégalo en un mensaje');
  },
  hecha: d => {
    const s = semana(d.l), it = s ? M.lista(e, cat, s).filter(x => x.id) : [], ya = it.filter(x => s.compra.marcados[x.k]), ex = [...e.extra], exya = ex.filter(x => x.ya), n = it.length + ex.length, nya = ya.length + exya.length;
    const fin = (xs, zs) => { cierra(); cambia(() => { if (xs.length) M.comprado(e, cat, s, xs, hoy()); M.comprarExtra(e, cat, zs, hoy()); }, () => { if (!xs.length) return 'Compra guardada'; const t = M.tareas(e, s, diaHoy()); return e.stock.some(l => l.cong && ALIMENTOS[l.k].pasillo !== 7) ? 'Guardado. Mira en la despensa qué va al congelador' : t && 'Compra guardada en la despensa'; }); };
    if (nya === n) return fin(it, ex);
    abre('¿Qué has comprado?', `<p>${nya ? `Has marcado ${nya} de ${n}.` : 'No has marcado ningún producto.'}</p>`, `${nya ? '<button type="button" class="b sec" data-x="ya">Solo lo marcado</button>' : ''}<button type="button" class="b" data-x="todo">Todo</button>`);
    $('[data-x=todo]', panel).onclick = () => fin(it, ex); if (nya) $('[data-x=ya]', panel).onclick = () => fin(ya, exya);
  },
  lote: d => {
    const l = e.stock.find(x => x.u === d.u); if (!l) return pinta(); const a = ALIMENTOS[l.k];
    abre(a.nombre, `<div class="fila">${fotoLote(l)}<span><b>${M.cantidad(l.k, l.g)}</b><small>${l.cong ? 'En el congelador' : `Hasta el ${dm(l.cad)}`}</small></span></div><div class="botones">${a.cong && !l.cong ? '<button type="button" class="b sec" data-x="cong">Lo he congelado</button>' : ''}<button type="button" class="b sec" data-x="mitad">Queda la mitad</button><button type="button" class="b tx peligro" data-x="fin">Ya no queda</button></div>`);
    const pon = (x, fn, t) => { const b = $(`[data-x=${x}]`, panel); if (b) b.onclick = () => { cierra(); const q = e.stock.find(y => y.u === d.u); if (q) cambia(() => fn(q), t); else { pinta(); aviso('Ya no estaba en la despensa'); } }; }; // se busca otra vez: puede haber cambiado con el panel abierto
    pon('cong', q => { q.cong = true; q.cad = M.sumaDias(hoy(), 90); }, 'Pasado al congelador'); pon('mitad', q => { q.g /= 2; }, 'Cantidad actualizada'); pon('fin', q => { e.stock.splice(e.stock.indexOf(q), 1); }, 'Quitado de la despensa');
  },
  anadir: pDespensa, otro: d => pOtro(+d.i),
  datos: d => { const x = persona(d.q) || yo(), propio = x.id === yo().id; abre(propio ? 'Tus datos' : `Datos de ${nombre(x)}`, `<form id="fdatos" data-q="${x.id}" novalidate style="display:grid;gap:22px">${familia() || x.nombre ? fNombre(x.nombre, propio) : ''}${fDatos(x.perfil, familia() || x.perfil.simple, propio)}</form>`, '<button type="submit" form="fdatos" class="b">Guardar</button>'); },
  objetivo: d => { const x = persona(d.q) || yo(), propio = x.id === yo().id; abre(x.perfil.simple ? propio ? 'Tu dieta' : `Dieta de ${nombre(x)}` : propio ? 'Tu objetivo' : `Objetivo de ${nombre(x)}`, `<form id="fobj" data-q="${x.id}" style="display:grid;gap:26px">${fObjetivo(x.perfil, propio)}</form>`, '<button type="submit" form="fobj" class="b">Guardar</button>'); },
  probar: () => { cierra(); probar.abre(); ir('probar'); $('h1', app).focus({ preventScroll: true }); },
  gustos: d => { const x = persona(d.q) || yo(), propio = x.id === yo().id; abre(propio ? 'Mis gustos' : `Gustos de ${nombre(x)}`, `<p class="suave">Cuentan a partir del próximo menú. Para aplicarlos ya, replanifica la semana.</p>${explicaGustos(propio)}${fGustos(x)}`, propio ? '<button type="button" class="b" data-a="probar">Seguir con los platos</button>' : '<button type="button" class="b" data-a="cerrar">Hecho</button>'); },
  copia: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...e, progreso: V.todo() })], { type: 'application/json' })); a.download = `mydiet-${hoy()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  importar: () => $('#fich').click(),
  borrar: () => { abre('Borrar todo', `<p>${nube?.activa() ? 'Este móvil sale de la familia y se borra todo lo que hay en él. Lo compartido sigue en los móviles de los demás.' : 'Se borran tu perfil, tus gustos, los menús y la despensa de este dispositivo. No se puede recuperar sin una copia.'}</p>`, '<button type="button" class="b sec" data-a="cerrar">Cancelar</button><button type="button" class="b" data-x="si" style="background:var(--mal);color:var(--fondo)">Borrar todo</button>'); $('[data-x=si]', panel).onclick = async () => { await nube?.salir(); await V.borraTodo(); localStorage.removeItem(CLAVE); localStorage.removeItem(YO); tema.elige('auto'); location.reload(); }; },
  altaatras: () => { if (pasoAlta === 1) alta.perfil = ponObj(alta.perfil, leeObj($('#falta'))); pasoAlta--; vAlta(); },
  cierracocina: () => { cocina.close(); acabaCocina(); }, antes: () => { ck.i--; pCocina(); }, despues: () => { ck.i++; pCocina(); },
  crono: d => { if (ck.cr[ck.i] && Date.now() < ck.cr[ck.i].fin) { delete ck.cr[ck.i]; } else ck.cr[ck.i] = { fin: Date.now() + d.min * 6e4 }; tictac(); apuntaCocina(); },
  fincocina: () => {
    const { s, dia, m, p } = ck, id = H(s.dias[dia], m, p).r; cocina.close(); acabaCocina();
    cambia(() => M.cocinado(e, s, dia, m, p), 'Hecho. Descontado de la despensa');
    if ('CN'.includes(m)) { abre(familia() ? '¿Qué te ha parecido?' : '¿Qué tal estaba?', `<div class="dplato"><p>${esc(POR_ID[id].nombre)}</p></div>`, [-1, 1, 2].map(v => `<button type="button" class="b ${v > 0 ? '' : 'sec'}" style="padding-inline:8px" data-v="${v}">${M.PLATO[v]}</button>`).join('')); panel.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { cierra(); marcaPlato(id, +b.dataset.v); }); }
  }
};
document.addEventListener('click', ev => {
  const t = ev.target; if (t.dataset?.c === 'nota' && M.marcaDe(yo(), t.dataset.r) === +t.value) { t.checked = false; return void marcaPlato(t.dataset.r, 0); } // tocar la marca puesta la quita
  const p = ev.target.closest('[data-pest]'); if (p) { cierra(); if (p.dataset.pest === 'progreso') progreso.inicio(); return ir(p.dataset.pest); }
  const b = ev.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset);
});
Object.assign(A, contador.acciones, progreso.acciones);
document.addEventListener('change', ev => {
  const t = ev.target, d = t.dataset; contador.cambio(t);
  if (d.c === 'gusto' && editando) { const v = +t.value; if (v === 2) delete editando.gustos[d.k]; else editando.gustos[d.k] = v; cuentaGustos(); if (e.personas.includes(editando)) guarda(); }
  if (d.c === 'nota') { if (marcaPlato(d.r, +t.value).length && abierto) abierto(); }
  if (d.c === 'marca' || d.c === 'marcax') { if (d.c === 'marcax') e.extra[d.i].ya = t.checked ? 1 : 0; else { const c = semana(d.l).compra; if (t.checked) c.marcados[d.k] = 1; else delete c.marcados[d.k]; } guarda(); t.closest('.item').classList.toggle('ya', t.checked); const todos = app.querySelectorAll('.tic input'), n = [...todos].filter(x => x.checked).length, pr = $('.progreso', app); pr?.setAttribute('aria-valuenow', n); if (pr) $('#cuantos').textContent = `${n} de ${todos.length} cogidos`; if (pr) pr.firstElementChild.style.transform = `scaleX(${n / todos.length})`; }
  if (d.c === 'estilo') {
    const s = semDe(), dia = +d.dia, m = d.m, h = s.dias[dia][m], est = t.value, varios = familia();
    cambia(() => { h.est = est; if (est && !POR_ID[h.r].estilo.includes(est)) { const xs = M.alternativas(e, cat, s, dia, m, est), x = xs.find(a => !a.faltan.length) || xs[0]; if (x) { pone(s, dia, m, x.r.id, est); return x; } return null; } return 0; },
      x => x === 0 ? '' : !x ? `No hay platos de ese estilo con ${varios ? 'los gustos de todos' : 'tus gustos'}` : x.faltan.length ? `${M.nombrePlato(deAlt(x))}. He añadido a la lista lo que falta` : M.nombrePlato(deAlt(x)));
    pPlato(dia, m); $(`[data-c=estilo][value="${est}"]`, panel)?.focus({ preventScroll: true });
  }
  if (t.closest('.rejilla')) t.classList.toggle('puesto', !!t.value);
  if (t.id === 'fich' && t.files[0]) t.files[0].text().then(x => { let o = null, priv = null; try { const j = JSON.parse(x); o = limpia(j); priv = j.progreso || null; } catch {} if (!o?.personas.length) return aviso('Ese archivo no es una copia de MyDiet.'); pCopia(o, priv); }).finally(() => { t.value = ''; });
});
document.addEventListener('submit', async ev => {
  ev.preventDefault(); const f = ev.target; if (haciendo) return;
  if (f.id === 'falta') {
    if (pasoAlta === 0) { const r = leeDatos(f); if (!r) return; aplicaDatos(alta, r); pasoAlta = 1; return vAlta(); }
    if (pasoAlta === 1) { if (malObj(f)) return; alta.perfil = ponObj(alta.perfil, leeObj(f)); pasoAlta = 2; return vAlta(); }
    const x = alta, entra = e.personas.length > 0;
    if (entra) { // en una familia que ya usa la app: entra en los menús desde hoy
      try { e.personas.push(x); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) M.sumarPersona(e, cat, s, x, l === lunesHoy() ? diaHoy() : 0); } catch { e.personas = e.personas.filter(y => y !== x); return aviso('Has quitado demasiados alimentos y no salen desayunos para ti. Deja alguno más.'); }
      ponYo(x.id); nube?.soy(x.id); guarda(); ir('hoy'); aviso('Ya estás dentro. Replanificad la semana para contar con tus gustos'); return;
    }
    e.personas.push(x); ponYo(x.id);
    const l = diaHoy() >= 5 ? M.sumaDias(lunesHoy(), 7) : lunesHoy();
    try { await mientras($('[type=submit]', f), () => creaSemana(l, {})); } catch { e.personas = []; return aviso('Has quitado demasiados alimentos y no sale ningún menú. Deja alguno más.'); }
    guarda(); ir('semana'); aviso('Este es tu primer menú. Toca un plato para cambiarlo'); return;
  }
  if (f.id === 'fpausa') {
    const h = f.elements.h.value; if (f.elements.h.validity.badInput || (h && !(h > hoy() && h <= M.sumaDias(hoy(), 365)))) { $('#ferr', f).textContent = 'Pon un día a partir de mañana, o déjalo vacío.'; return f.elements.h.focus(); }
    semVista = null; cierra(); cambia(() => M.pausar(e, hoy(), h), h ? `En pausa hasta el ${diaLargo(h)}` : 'En pausa hasta que la reanudes'); return;
  }
  if (f.id === 'fplan') {
    const d = new FormData(f), sel = {}, fuera = {}, estilo = {}, l = f.dataset.l, ini = iniDe(l), no = {};
    M.DIAS.forEach((_, i) => ['C', 'N'].forEach(m => { const v = d.get(`s${i}${m}`); if (!v) return; sel[i + m] = v; if (v === 'fuera') fuera[i + m] = 1; else estilo[i + m] = v; }));
    if (familia()) for (const x of e.personas) for (const k in leeHorario(d, ini, x.id)) (no[k] ??= {})[x.id] = 1;
    const tt = String(d.get('tope') || '').replace(/[\s€]/g, '').replace(',', '.'), tope = tt ? Math.floor(Number(tt)) : 0;
    if (tt && !(tope >= TOPE[0] && tope <= TOPE[1])) { $('#ferr', f).textContent = 'Escribe un tope entre 10 y 2.000 €, o déjalo vacío.'; return $('#ftope', f).focus(); }
    const antes = JSON.stringify(e);
    try { yo().perfil.entrenos = M.DIAS.map((_, i) => d.has('e' + i) ? 1 : 0); await mientras($('[form=fplan]', panel), () => creaSemana(l, { modo: d.get('modo'), quierePrep: !!d.get('prep'), fuera, estilo, no, ...(tope ? { tope } : {}) })); } catch { e = JSON.parse(antes); fijaPerfiles(); return aviso(familia() ? 'Con los gustos de todos no sale un menú completo. Pasad algún alimento de «Nunca» a «Poco» o quitad el «No» a algún plato.' : 'Con tus gustos no sale un menú completo. Pasa algún alimento de «Nunca» a «Poco» o quita el «No» a algún plato.'); }
    e.ultima = { modo: d.get('modo'), quierePrep: !!d.get('prep'), sel, ...conTope(tope) };
    const v = version, sale = M.gasto(e, cat, semana(l)) + M.gastoExtra(e, cat); guarda(); cierra(); semVista = l; ir('semana');
    aviso(!tope ? 'Menú listo, con su lista de la compra' : sale <= tope + .005 ? `Menú listo: la lista son unos ${eur(sale)}, dentro de tu tope` : `Con ${enEuros(tope)} no llega. Lo más barato que he encontrado son unos ${eur(sale)}`, 'Deshacer', () => deshaz(antes, v)); return;
  }
  if (f.id === 'fdatos') { const x = persona(f.dataset.q), r = leeDatos(f); if (!x || !r) return; const era = !!x.perfil.simple; cierra(); cambia(() => { aplicaDatos(x, r); return recalcula(); }, conMenu('Datos guardados')); if (era && !r.simple) A.objetivo({ q: x.id }); }
  if (f.id === 'fobj') { const x = persona(f.dataset.q), r = leeObj(f); if (!x || malObj(f)) return; cierra(); cambia(() => { x.perfil = ponObj(x.perfil, r); return recalcula(); }, conMenu(x.perfil.simple ? 'Dieta guardada' : 'Objetivo guardado')); }
  if (f.id === 'fhorario') {
    const x = persona(f.dataset.q); if (!x) return; const fu = leeHorario(new FormData(f)), antes = x.fuera; cierra();
    // Solo cambia lo que ha cambiado: lo que se haya tocado a mano otros días se respeta
    cambia(() => { x.fuera = fu; for (const [l, s] of Object.entries(e.semanas)) { if (l < lunesHoy()) continue; const ini = l === lunesHoy() ? diaHoy() : 0; for (const k of new Set([...Object.keys(antes), ...Object.keys(fu)])) { const i = +k[0], m = k[1], h = s.dias[i][m]; if (!!antes[k] === !!fu[k] || i < ini || h.hecho) continue; if (fu[k]) M.comerFuera(e, cat, s, i, m, hoy(), x.id); else if (h.fuera || h.no[x.id]) M.volverACasa(e, cat, s, i, m, x.id); } } }, 'Guardado. Ya cuenta en los menús');
  }
  if (f.id === 'fnueva') {
    const r = leeDatos(f); if (!r) return; const x = M.nuevaPersona(); aplicaDatos(x, r); cierra();
    cambia(() => { e.personas.push(x); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) M.sumarPersona(e, cat, s, x, l === lunesHoy() ? diaHoy() : 0); }, `${nombre(x)} ya cuenta en los menús`);
    A.objetivo({ q: x.id });
  }
  if (f.id === 'fanade') {
    const d = new FormData(f), k = d.get('k'), id = f.dataset.id, n = +d.get('n');
    if (!k) { pDespensa(); return guardaOtro(id ? { id } : { t: f.dataset.t }); }
    const p = id || cat.porAlimento[k][0], ud = ALIMENTOS[k].ud || 0, g = cat.productos[p].pz && ud ? ud * 3 : M.gramos(cat, k, p);
    pDespensa();
    cambia(() => { M.guardar(e, k, Math.max(ud, Math.round(g * n)), hoy(), id); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy() && !s.compra.veces) M.ajustar(e, cat, s); }, `${ALIMENTOS[k].nombre} en la despensa`);
  }
});

function delEnlace() {
  if (nube?.invitado()) return;
  const h = location.hash, url = location.href; if (!h.startsWith('#compra=')) return; history.replaceState(null, '', location.pathname);
  const o = M.leerEnlace(cat, h.slice(8)); if (!o) return aviso('No se ha podido leer ese enlace de la compra.');
  if (e.personas.length) return recibida(o);
  // Los enlaces se abren en el navegador, y en el iPhone la app de la pantalla de inicio guarda sus datos aparte
  abre('Compra hecha', '<p>Este enlace es para guardar la compra en MyDiet, pero aquí no está tu menú.</p><p>Si tienes MyDiet en la pantalla de inicio, sus datos están solo allí:</p><ol class="puntos"><li style="grid-template-columns:26px 1fr"><b>1</b><span>Copia el enlace.</span></li><li style="grid-template-columns:26px 1fr"><b>2</b><span>Abre MyDiet desde la pantalla de inicio y entra en Lista.</span></li><li style="grid-template-columns:26px 1fr"><b>3</b><span>Toca «Me han mandado la compra hecha» y pega el enlace.</span></li></ol>', '<button type="button" class="b" data-x="copia">Copiar el enlace</button>');
  $('[data-x=copia]', panel).onclick = async () => { try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { prompt('Copia este enlace:', url); } };
}
// El mismo enlace, pegado a mano desde la app
function pPegar() {
  abre('Me han mandado la compra hecha', '<form id="fpega" novalidate style="display:grid;gap:14px"><div class="campo"><label for="fenl">Pega aquí el enlace</label><input id="fenl" name="u" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></div><p class="error" id="ferr" role="alert"></p><p class="suave">Es el que envía quien ha hecho la compra al tocar «Avisar de que está comprado».</p></form>', '<button type="submit" form="fpega" class="b">Abrir</button>');
  $('#fpega', panel).onsubmit = ev => {
    ev.preventDefault(); ev.stopPropagation(); const t = $('#fenl', panel).value, c = /#compra=([^\s"'<>]+)/.exec(t), o = c && M.leerEnlace(cat, c[1]);
    if (!o) { $('#ferr', panel).textContent = /lista\.html#/.test(t) ? 'Ese enlace es el de la lista para comprar. Hace falta el que llega al terminar.' : 'Ese no es un enlace de compra hecha. Cópialo entero y pégalo otra vez.'; return $('#fenl', panel).focus(); }
    cierra(); recibida(o);
  };
  $('#fenl', panel).focus({ preventScroll: true });
}
addEventListener('hashchange', delEnlace);
try {
  cat = await abreCatalogo();
  e = lee() || M.vacio();
  nube = creaNube({
    estado: () => e, pon: ponRemoto, compon, yo, ponYo, perdido: () => !!yoId && !M.personaDe(e, yoId), pinta: () => { if (!enAlta && e.personas.length) pinta(); }, abre, cierra, aviso, esc, ico, cara,
    ocupado: () => haciendo || panel.open || cocina.open || pest === 'probar' || enAlta,
    ponNombre: n => { yo().nombre = n; guarda(); },
    alta: () => { alta = M.nuevaPersona('', { sexo: '', objetivo: 'mantener', actividad: 'media', entrenos: [0, 0, 0, 0, 0, 0, 0], pesos: [] }); pasoAlta = 0; vAlta(); },
    listo: () => { M.ponerAlDia(e, hoy()); guarda(); ir('hoy'); },
    // Entra en la familia con lo que tenía en este móvil: sus datos, sus gustos y sus marcas
    traer: p => { const x = { ...p, id: M.personaDe(e, p.id) ? M.idNueva() : p.id, fuera: {} }; try { e.personas.push(x); for (const [l, s] of Object.entries(e.semanas)) if (l >= lunesHoy()) M.sumarPersona(e, cat, s, x, l === lunesHoy() ? diaHoy() : 0); } catch { e.personas = e.personas.filter(y => y !== x); return aviso('Con tus gustos no salen desayunos. Deja algún alimento más.'); } ponYo(x.id); V.mueve(p.id, x.id); nube.soy(x.id); guarda(); ir('hoy'); aviso('Ya estás dentro. Replanificad la semana para contar con tus gustos'); }
  });
  if (e.personas.length && !M.personaDe(e, yoId) && !nube?.activa()) ponYo(e.personas[0].id);
  nube?.inicia();
  if (e.personas.length) { compon(); guarda(false); pasaElDia(); pinta(); if (nube?.activa() && !yoId) nube.pregunta(); else delEnlace(); if (!panel.open) sigueCocinando(); } else { vAlta(); delEnlace(); }
  setTimeout(limpiaQuitados, 1200);
  setTimeout(() => progreso.alDia(), 1500); // guarda el historial antes de que el menú borre las semanas viejas
  setTimeout(abreHilo, 2500); // se prepara cuando ya se ve la pantalla
} catch (err) { app.innerHTML = ''; throw err; } // arranque.js lo arregla o avisa
