// Pantallas de la pestaña Progreso. Las cuentas están en progreso.js y nutricion.js; lo que no sale de este móvil, en privado.js
import * as M from './motor.js';
import * as K from './contador.js';
import * as P from './progreso.js';
import * as V from './privado.js';
import { linea, barras, chispa, anio, toca } from './graficas.js';
import { objetivos, objetivoDia, tendencia, tocaRevisar, reparto, repartoDe, llegada, RANGO, ritmoDe, conRitmo, NIVEL, GRASA, KG, MIN_COMIDA } from './nutricion.js';
import { NUTRIENTES, NUTRIENTE, GRUPOS_N, referencia, punto } from './nutrientes.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { miles, kg, deci, leeNum, barra, DIETAS, PROT, comeAsi, pideMacros, ponGramos, textoRitmo, mandoRitmo, mueveRitmo, cifrasDe } from './pcontador.js';
import { esc, minus, ico, aviso } from './comun.js';
const $ = (s, d) => d.querySelector(s), junta = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
const larga = f => M.fecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }), corta = f => M.fecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), conAnio = f => M.fecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const mas = (x, f = miles) => { const t = f(Math.abs(x)); return `${!/[1-9]/.test(t) ? '' : x > 0 ? '+' : '−'}${t}`; }, dec1 = x => kg(Math.round(x * 10) / 10), dec2 = x => kg(Math.round(x * 100) / 100, 2);
const OBJ = { perder: 'Perder grasa', mantener: 'Mantener el peso', ganar: 'Ganar músculo', recomponer: 'Perder grasa y ganar músculo' }, PROG = { '': 'Guiado', medias: 'A medias', manual: 'Manual' };
const RANGOS = [[30, '1 mes'], [90, '3 meses'], [180, '6 meses'], [365, '1 año']];
// Cantidades de vitaminas y minerales: con decimales solo si hacen falta
const cant = (v, u) => `${v >= 100 ? miles(v) : v >= 10 ? kg(Math.round(v)) : dec1(v)}${u ? ` ${u}` : ''}`;
// «plan» es lo que toca comer y «nutricion» lo que se ha comido. Gasto no sale de primeras: se pone en Personalizar o se abre desde Balance
// Van por parejas: cómo voy, lo que toca y lo comido, la diferencia y cómo se ajusta, el cuerpo, la constancia
const SECCIONES = [['peso', 'Peso'], ['objetivo', 'Objetivo'], ['plan', 'Calorías y macros'], ['nutricion', 'Comido'], ['micros', 'Vitaminas y minerales'], ['balance', 'Balance'], ['estrategia', 'Estrategia'], ['medidas', 'Medidas'], ['fotos', 'Fotos'], ['pasos', 'Pasos'], ['habitos', 'Hábitos'], ['gasto', 'Gasto']];
const ORDEN_ANTES = 'peso,nutricion,objetivo,balance,plan,micros,habitos,medidas,fotos,pasos,estrategia'; // quien solo eligió qué se ve, sin moverlo, estrena el orden nuevo
const FIJOS0 = ['fibra', 'ca', 'fe', 'mg', 'c', 'd'];
const NOTA_FOTOS = 'Las fotos, las medidas, los pasos y el ciclo se quedan en este móvil. No se comparten con la familia.';

export function creaProgreso({ app, panel, abre, cierra, datos, yo, persona, nombre, ligada, cambia, ir, pinta, recalcula, conMenu, verDia }) {
  let pag = '', id = '', rango = 90, dato = 0, contra = 'gasto', nmic = 7, mk = 'fibra', med = '', mes = '', par = [], ctx = null, visto = 0;
  const hoy = () => M.iso(new Date()), e = () => datos(), quien = () => persona(id) || yo(), deMi = () => quien().id === yo().id;
  // Todo lo de quien se mira, calculado una vez por pantalla y solo lo que haga falta
  const c = () => ctx ??= (() => { const q = quien(), z = V.de(q.id), m = {}; const vago = (k, f) => m[k] ??= f(); return { q, p: q.perfil, z, o: objetivos(q.perfil), h: (n = 365) => vago('h' + n, () => P.historia(q, z, hoy(), n)), micros: n => vago('m' + n, () => n === 1 ? [P.microsDia(e(), q, K.cuenta(e(), q, hoy(), hoy()), true)] : P.microsDias(e(), q, hoy(), n)), pasos: () => vago('p', () => P.pasos(z, hoy())), camino: () => vago('c', () => P.camino(q.perfil, hoy())) }; })();
  // El historial se guarda aunque nadie abra esta pestaña: el menú solo conserva ocho semanas
  function alDia() { let algo = false; for (const q of e()?.personas || []) if (!ligada(q.id)) algo = P.apuntaDias(e(), q, V.de(q.id), hoy()) || algo; if (algo) V.guarda(); }
  // Cambios que solo son de este móvil, también se pueden deshacer
  function apunta(fn, texto) { const antes = JSON.stringify(V.todo()); fn(c().z); if (!V.guarda()) aviso('No se ha podido guardar. Libera espacio en el móvil.'); else if (texto) aviso(texto, 'Deshacer', () => { V.pon(JSON.parse(antes)); pinta(); }); pinta(); }

  // ——— Piezas
  const cab = (t, vuelve = '') => `<header class="cab cvolver"><button type="button" class="redondo" data-a="pgir" data-p="${vuelve}" aria-label="Volver a ${vuelve ? 'la lista' : 'Progreso'}">${ico('atras')}</button><h1>${t}</h1></header>`;
  const grupo = (a, v, ops, et) => `<div class="op juntos" role="group" aria-label="${et}">${ops.map(([k, n]) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${String(k) === String(v)}">${n}</button>`).join('')}</div>`;
  const rangos = () => grupo('pgrango', rango, RANGOS, 'Periodo');
  const tabla = (xs) => `<ul class="puntos tabla">${xs.map(([a, b, s]) => `<li><span>${a}${s ? `<small>${s}</small>` : ''}</span><b>${b}</b></li>`).join('')}</ul>`;
  const datosDe = (cabs, fs) => fs.length ? `<details class="plega"><summary>Ver los datos</summary><div class="tabla-d" tabindex="0"><table><thead><tr>${cabs.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${fs.slice(0, 400).map(f => `<tr>${f.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : '';
  const DE = { 3: 'En 3 días', 7: 'En 7 días', 14: 'En 14 días', 30: 'En 30 días', 90: 'En 90 días' };
  const cambios = (serie, f, u) => { const xs = P.cambiosDe(serie, hoy()).filter(x => x.dif !== null); return xs.length ? `<section><h2>Cambios</h2>${tabla(xs.map(x => [DE[x.n], `${mas(x.dif, f)} ${u}`]))}</section>` : ''; };
  const sinPeso = t => `${t}<section><p>Para esto hacen falta el peso y la altura. ${deMi() ? 'Tu' : 'Su'} ración sale ahora de la edad y el sexo.</p><div class="botones" style="margin-top:12px"><button type="button" class="b" data-a="datos" data-q="${quien().id}">Poner peso y altura</button></div></section>`;
  const num = (v, u, s) => `<p class="kcal"><b>${v}</b> ${u}${s ? `<small>${s}</small>` : ''}</p>`;
  const campo = (k, n, u, v, x = '') => `<div class="campo"><label for="${k}">${n}</label><span class="u"><input id="${k}" name="${k}" inputmode="decimal" autocomplete="off" value="${v ?? ''}" ${x}><i>${u}</i></span></div>`;
  const cFecha = (f, n = 'Fecha') => `<div class="campo"><label for="fdia">${n}</label><input id="fdia" name="fdia" type="date" value="${f}" max="${hoy()}" required></div>`;
  const leeFecha = x => /^\d{4}-\d\d-\d\d$/.test(x.value) && x.value <= hoy() ? x.value : '';
  const envia = (id, fn) => { $('#' + id, panel).onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); fn(ev.target); }; };
  const semanas = d => { const n = Math.max(1, Math.round(d / 7)); return n === 1 ? 'una semana' : `${n} semanas`; }, cuantosDias = n => `${n} ${n === 1 ? 'día' : 'días'}`;
  const falla = (t, k) => { $('#ferr', panel).textContent = t; if (k) $('#' + k, panel)?.focus(); };
  const ERR = '<p class="error" id="ferr" role="alert"></p>', coma = v => v === undefined || v === '' ? '' : String(v).replace('.', ',');

  // ——— Panel
  // Los paneles ordenados antes de que existiera «plan» guardan el sitio: Comido va donde estaba Gasto
  const panelDe = v => {
    const ks = SECCIONES.map(x => x[0]), nuevo = v.orden?.includes('plan'), pasa = xs => nuevo ? xs || [] : (xs || []).map(k => k === 'gasto' ? 'nutricion' : k === 'nutricion' ? 'plan' : k), g = pasa(v.orden).filter(k => ks.includes(k)), o = g.filter(k => k !== 'gasto').join() === ORDEN_ANTES ? [] : g;
    return { ks: [...o, ...ks.filter(k => !o.includes(k))], fuera: nuevo ? pasa(v.ocultas) : [...pasa(v.ocultas), 'gasto'] };
  };
  const estadoGasto = () => { const { q, p } = c(), r = K.revision(e(), q, hoy(), c().pasos().kcal); return r.listo ? p.gasto ? 'Medido' : 'Listo para medir' : 'Reuniendo datos'; };
  const macros = o => `<span class="metas">${[['Proteína', o.prot], ['Hidratos', o.hid], ['Grasa', o.grasa]].map(([n, v]) => `<span>${n} <i>${miles(v)} g</i></span>`).join('')}</span>`;
  const FICHA = {
    peso: () => { const ts = c().h().todos, u = ts.at(-1), r = P.ritmo(ts, hoy()); return [u ? `${dec1(u.t)} kg` : 'Sin datos', r === null ? 'Tendencia' : Math.abs(r) < .05 ? 'Estable' : `${mas(r, dec2)} kg por semana`, chispa(ts.slice(-40).map(x => x.t))]; },
    gasto: () => { const s = c().h().gasto; return [`${miles(c().o.gasto)} kcal`, estadoGasto(), s.some(x => x.medido) ? chispa(s.slice(-60).map(x => x.k)) : '']; },
    objetivo: () => { const k = c().camino(); return k.m && !k.mant ? [k.listo ? 'Conseguido' : `${Math.round(k.hecho * 100)} %`, k.fecha ? `Llegas el ${corta(k.fecha)}` : `Hasta ${dec1(k.m.kg)} kg`, linea2(k.hecho)] : [k.m ? `${dec1(k.m.kg)} kg` : minus(OBJ[c().o.objetivo]).replace(/^./, x => x.toUpperCase()), k.m ? `Estás a ${dec1(Math.abs(k.lejos))} kg` : 'Pon un peso y verás la fecha', '']; },
    balance: () => { const b = P.balance(c().h(), contra, 30, hoy()); return [b.ds.length ? `${mas(b.dif)} kcal` : 'Sin datos', `Al día, frente ${contra === 'gasto' ? 'al gasto' : 'al tope'}`, b.ds.length > 1 ? chispa(b.ds.map(x => x.come - x.frente)) : '']; },
    nutricion: () => { const xs = c().h().comido.filter(x => x.ok).slice(-7); return [xs.length ? `${miles(media(xs, 'kcal'))} kcal` : 'Sin datos', xs.length ? `Media de ${xs.length} ${xs.length === 1 ? 'día' : 'días'}` : 'Hacen falta días completos', xs.length ? macros({ prot: media(xs, 'p'), hid: media(xs, 'h'), grasa: media(xs, 'g') }) + chispa(xs.map(x => x.kcal)) : '']; },
    habitos: () => { const h = P.habitos(c().q, c().z, hoy(), 30, f => M.enPausa(e(), f)), x = c().p.simple ? h.comida : h.peso; return [`${x.racha} ${x.racha === 1 ? 'semana' : 'semanas'}`, c().p.simple ? 'De racha con la comida' : 'De racha pesándote'.replace('pesándote', deMi() ? 'pesándote' : 'con el peso'), '']; },
    medidas: () => { const ks = elegidas(), s = [...ks.filter(k => k === 'cintura'), ...ks].map(k => [k, P.serieMedida(c().z, k)]).find(x => x[1].length); return s ? [`${dec1(s[1].at(-1).v)} ${V.unidadDe(s[0])}`, V.NOMBRE_MEDIDA[s[0]], chispa(s[1].map(x => x.v))] : ['Sin datos', 'Cintura, brazo, muslo…', '']; },
    fotos: () => ['Antes y después', 'De frente, de lado y de espaldas', ''], pasos: () => { const x = c().pasos(); return [x.semana === null ? 'Sin datos' : miles(x.semana), 'Pasos al día, esta semana', chispa(x.xs.slice(-30).map(y => y.n))]; },
    plan: () => { const o = c().o; return [`${miles(o.kcal)} kcal`, `${deMi() ? 'Tu' : 'Su'} objetivo, de media`, macros(o)]; },
    estrategia: () => [PROG[c().p.prog || ''], comeAsi(c().p), '']
  };
  const media = (xs, k) => xs.length ? xs.reduce((a, x) => a + x[k], 0) / xs.length : 0;
  const linea2 = v => `<span class="progreso" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})"></i></span>`;
  const elegidas = () => c().z.ver.medidas || V.MEDIDAS0;
  function vPanel() {
    alDia(); ctx = null;
    const { q, p, z } = c(), gente = e().personas.filter(x => !ligada(x.id)), { ks: todas, fuera } = panelDe(z.ver), ks = todas.filter(k => !fuera.includes(k) && !(p.simple && ['peso', 'gasto', 'objetivo', 'balance'].includes(k)));
    const toca = !p.simple && p.pesos.length > 1 && tocaRevisar(p, hoy()), k = !p.simple && c().camino();
    return `<header class="cab"><h1>Progreso</h1><button type="button" class="b tx" data-a="pgpersonaliza">Personalizar</button></header>
    ${gente.length > 1 ? `<div class="op" role="group" aria-label="Persona">${gente.map(x => `<button type="button" data-a="pgquien" data-q="${x.id}" aria-pressed="${x === q}">${esc(nombre(x))}</button>`).join('')}</div>` : ''}
    ${k?.listo ? `<div class="nota-b"><p><b>${deMi() ? 'Has llegado' : 'Ha llegado'} a ${dec1(k.m.kg)} kg.</b> Ahora toca mantenerlo, o poner otro peso.</p><div class="botones"><button type="button" class="b" data-a="pgmantener">Mantener este peso</button><button type="button" class="b tx" data-a="pgmeta">Poner otro</button></div></div>` : ''}
    ${toca ? `<button type="button" class="fila suelta" data-a="crevision"><span class="redondo">${ico('semana')}</span><span><b>Revisión de la semana</b><small>Repasa los días y pon los objetivos al día</small></span>${ico('sigue')}</button>` : ''}
    ${p.simple ? `<div class="nota-b"><p><b>Con el peso y la altura hay mucho más:</b> tendencia, gasto real, balance y objetivo con fecha.</p><button type="button" class="b" data-a="datos" data-q="${q.id}">Poner peso y altura</button></div>` : ''}
    <div class="fichas">${ks.map(k => k === 'micros' ? fMicros() : (([v, s, g]) => `<button type="button" class="ficha" data-a="pgir" data-p="${k}"><small>${SECCIONES.find(x => x[0] === k)[1]}</small><b>${v}</b>${g}<span>${s}</span></button>`)(FICHA[k]())).join('')}</div>
    <ul class="filas"><li><button type="button" class="fila" data-a="pgir" data-p="exportar"><span><b>Descargar los datos</b><small>En hojas de cálculo, para Excel o Numbers</small></span>${ico('sigue')}</button></li><li><button type="button" class="fila" data-a="pgir" data-p="como"><span><b>Cómo funciona todo esto</b><small>De dónde sale cada número</small></span>${ico('sigue')}</button></li></ul>`;
  }
  function pPersonaliza() {
    const { z } = c(); let { ks, fuera } = panelDe(z.ver); fuera = new Set(fuera);
    abre('Personalizar', '<p class="suave">Elige qué sale en Progreso y en qué orden.</p><ul class="filas mueve"></ul>', '<button type="button" class="b sec" data-x="igual">Restablecer</button><button type="button" class="b" data-x="si">Guardar</button>');
    const ul = $('.mueve', panel), N = Object.fromEntries(SECCIONES), ver = foco => { ul.innerHTML = ks.map((k, i) => `<li class="item"><label class="tic"><input type="checkbox" data-k="${k}" ${fuera.has(k) ? '' : 'checked'}><span>${ico('ok')}</span><span class="oculto">Ver ${N[k]}</span></label><b>${N[k]}</b><button type="button" class="redondo sube" data-i="${i}" data-d="-1" aria-label="Subir ${N[k]}" ${i ? '' : 'disabled'}>${ico('atras')}</button><button type="button" class="redondo baja" data-i="${i}" data-d="1" aria-label="Bajar ${N[k]}" ${i < ks.length - 1 ? '' : 'disabled'}>${ico('atras')}</button></li>`).join(''); if (foco) (ul.querySelector(`${foco}:not(:disabled)`) || ul.querySelector('button:not(:disabled)')).focus(); };
    ul.onchange = ev => { const k = ev.target.dataset.k; if (ev.target.checked) fuera.delete(k); else fuera.add(k); };
    ul.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, j = i + +b.dataset.d; [ks[i], ks[j]] = [ks[j], ks[i]]; ver(`li:nth-child(${j + 1}) ${b.dataset.d < 0 ? '.sube' : '.baja'}`); };
    $('[data-x=igual]', panel).onclick = () => { cierra(); apunta(z => { delete z.ver.orden; delete z.ver.ocultas; }, 'Panel como al principio'); };
    $('[data-x=si]', panel).onclick = () => { if (fuera.size === ks.length) return aviso('Deja al menos una sección.'); cierra(); apunta(z => { z.ver.orden = ks; z.ver.ocultas = [...fuera]; }, 'Panel guardado'); };
    ver();
  }

  // ——— Peso
  function vPeso() {
    const t = cab('Peso'), { p, z } = c(); if (p.simple) return sinPeso(t);
    const h = c().h(rango), ts = h.todos, u = ts.at(-1), boton = `<div class="botones"><button type="button" class="b" data-a="cpeso">${ico('mas')}Apuntar peso</button>${ts.length ? '<button type="button" class="b sec" data-a="pgpesos">Corregir los apuntados</button>' : ''}</div>`;
    if (ts.length < 2) return `${t}<section><p>${ts.length ? `El ${larga(u.f)}: ${dec1(u.kg)} kg. ` : ''}Con dos pesadas ya sale la tendencia. Lo ideal es pesarse tres días a la semana o más, al levantarse.</p></section>${boton}`;
    const r = P.ritmo(ts, hoy()), xs = h.pesos.length > 1 ? h.pesos : ts.slice(-2), reglas = Object.keys(z.regla).filter(f => f >= xs[0].f && z.ver.ciclo), bal = r === null ? null : r * KG / 7;
    return `${t}<section>${num(dec1(u.t), 'kg', `Tendencia${r === null ? '' : Math.abs(r) < .05 ? ', estable' : `, ${r < 0 ? 'bajando' : 'subiendo'} ${dec2(Math.abs(r))} kg a la semana`}`)}</section>${rangos()}
    ${linea('peso', { titulo: `Tendencia del peso, de ${dec1(xs[0].t)} a ${dec1(xs.at(-1).t)} kilos`, linea: xs.map(x => ({ f: x.f, v: x.t, kg: x.kg })), puntos: xs.map(x => ({ f: x.f, v: x.kg })), niveles: p.meta && Math.abs(p.meta.kg - u.t) < 8 ? [{ v: p.meta.kg, t: 'Objetivo' }] : [], bandas: reglas, desde: xs[0].f, hasta: xs.at(-1).f, fmt: v => dec1(v), dice: x => `${larga(x.f)}: ${dec1(x.kg)} kg en la báscula, ${dec1(x.v)} de tendencia.`, pie: `Los puntos son la báscula y la línea, la tendencia.${reglas.length ? ' Las franjas son los días de regla.' : ''} Toca para ver cada día.` })}
    ${boton}${cambios(ts.map(x => ({ f: x.f, v: x.t })), dec1, 'kg')}
    ${bal === null ? '' : `<section><h2>Qué quiere decir</h2>${tabla([[bal < 0 ? 'Déficit que indica la báscula' : 'Superávit que indica la báscula', `${miles(Math.abs(bal))} kcal al día`, 'Con el ritmo de los últimos 20 días'], ['Dentro de 30 días, a este ritmo', `${dec1(u.t + r / 7 * 30)} kg`]])}</section>`}
    ${datosDe(['Día', 'Báscula', 'Tendencia'], [...h.pesos].reverse().map(x => [corta(x.f), dec1(x.kg), dec1(x.t)]))}`;
  }
  function pPeso(f = hoy()) {
    const q = visible() ? quien() : yo(), p = q.perfil, ult = [...p.pesos].sort((a, b) => a.f < b.f ? 1 : -1)[0], ya = f => p.pesos.find(x => x.f === f)?.kg;
    abre('Apuntar peso', `<form id="fcpeso" novalidate style="display:grid;gap:14px">${campo('ckg', q.id === yo().id ? 'Tu peso' : `Peso de ${esc(nombre(q))}`, 'kg', coma(ya(f)), `enterkeyhint="done" placeholder="${kg(ult?.kg || p.peso)}"`)}${cFecha(f, 'Día')}${ERR}<p class="suave">Lo mejor: al levantarte, después de ir al baño y antes de desayunar. Un día suelto no dice nada; lo que cuenta es la tendencia.</p></form>`, '<button type="submit" form="fcpeso" class="b">Guardar</button>');
    const inp = $('#ckg', panel), dia = $('#fdia', panel); dia.onchange = () => { inp.value = coma(ya(dia.value)); };
    envia('fcpeso', () => { const d = leeFecha(dia); if (!d) return falla('Elige un día que ya haya llegado.', 'fdia'); if (ponPeso(q, d, inp.value)) cierra(); });
    inp.focus({ preventScroll: true });
  }
  // Devuelve si se ha podido apuntar
  function ponPeso(q, f, texto, callado) {
    const v = Math.round(leeNum(texto) * 10) / 10, p = q.perfil; if (!(v >= 35 && v <= 250)) { falla('Escribe el peso en kilos, entre 35 y 250.', 'ckg'); return false; }
    cambia(() => {
      p.pesos = [...p.pesos.filter(x => x.f !== f), { f, kg: v }].sort((a, b) => a.f < b.f ? -1 : 1);
      // Si la tendencia ya se ha alejado un kilo del peso con el que se calculó todo, se pone al día
      const t = Math.round(tendencia(p.pesos).at(-1).t * 10) / 10; if (p.pesos.length < 3 || Math.abs(t - p.peso) < 1) return null; p.peso = t; return recalcula();
    }, callado ? '' : conMenu('Peso apuntado')); return true;
  }
  function pPesos() {
    const { p } = c(), ps = [...p.pesos].sort((a, b) => a.f < b.f ? 1 : -1);
    abre('Pesos apuntados', ps.length ? `<ul class="puntos tabla">${ps.slice(0, 200).map(x => `<li><span>${conAnio(x.f)}</span><b>${kg(x.kg)} kg</b><button type="button" class="redondo chico" data-borra="${x.f}" aria-label="Borrar el del ${larga(x.f)}">${ico('borrar')}</button></li>`).join('')}</ul>` : '<p class="suave">No queda ninguno.</p>');
    panel.querySelectorAll('[data-borra]').forEach(b => { b.onclick = () => { const q = quien().perfil; cambia(() => { q.pesos = q.pesos.filter(x => x.f !== b.dataset.borra); }, 'Peso borrado'); pPesos(); }; });
  }

  // ——— Gasto
  const faltan = r => junta([r.faltan.pesos ? `${r.faltan.pesos} ${r.faltan.pesos === 1 ? 'pesada' : 'pesadas'}` : '', r.faltan.comida ? `${r.faltan.comida} ${r.faltan.comida === 1 ? 'día' : 'días'} de comida completos` : '', !r.faltan.pesos && r.faltan.dias ? `que ${r.faltan.dias === 1 ? 'pase' : 'pasen'} ${cuantosDias(r.faltan.dias)} más entre la primera pesada y la última` : ''].filter(Boolean));
  function vGasto() {
    const t = cab('Gasto'), { q, p, o } = c(); if (p.simple) return sinPeso(t);
    const r = K.revision(e(), q, hoy(), c().pasos().kcal), g = c().h(rango).gasto, i = g.findIndex(x => x.medido), xs = i < 0 ? [] : g.slice(i), toca = tocaRevisar(p, hoy()), hecho = 1 - (r.faltan.dias / 14 + r.faltan.pesos / 5 + r.faltan.comida / MIN_COMIDA) / 3, ps = c().pasos();
    return `${t}<section>${num(miles(o.gasto), 'kcal al día', o.medido ? 'El que se usa ahora, medido con la comida y el peso' : 'Estimado con una fórmula, a la baja')}</section>
    ${xs.length > 1 ? `${rangos()}${linea('gasto', { titulo: `Gasto medido, de ${miles(xs[0].k)} a ${miles(xs.at(-1).k)} kilocalorías al día`, linea: xs.map(x => ({ f: x.f, v: x.k, medido: x.medido })), desde: xs[0].f, hasta: xs.at(-1).f, fmt: miles, dice: x => `${larga(x.f)}: ${miles(x.v)} kcal al día${x.medido ? '' : ', en pausa por falta de datos'}.`, pie: 'Lo que gastas cada día, medido con los 28 días anteriores.' + (g.at(-1).medido ? ` Hoy, ${miles(g.at(-1).k)} kcal.` : ' Ahora está en pausa: faltan datos.') })}${cambios(xs.filter(x => x.medido).map(x => ({ f: x.f, v: x.k })), miles, 'kcal')}` : ''}
    <section><h2>${r.listo ? 'Próxima revisión' : 'Reuniendo datos'}</h2>${r.listo ? toca ? '<p>Ya hay datos bastantes. En la revisión, el gasto medido pasa a tus objetivos.</p><div class="botones" style="margin-top:12px"><button type="button" class="b" data-a="crevision">Hacer la revisión</button></div>'.replace('tus objetivos', deMi() ? 'tus objetivos' : 'sus objetivos') : `<p>El ${larga(M.sumaDias(p.revisa || hoy(), 7))}. Los objetivos se cambian una vez a la semana, para no ir detrás de cada bajada y cada subida.</p>` : `<div class="progreso" role="progressbar" aria-label="Datos para medir el gasto" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(hecho * 100)}" style="margin:10px 0"><i style="transform:scaleX(${hecho.toFixed(2)})"></i></div><p class="suave">${o.medido ? 'El gasto se queda como estaba. Para volver a medirlo' : 'Para medir el de verdad'} ${r.faltan.pesos + r.faltan.comida === 1 ? 'falta' : 'faltan'} ${faltan(r)}. Cuentan los últimos 28 días.</p>`}</section>
    ${tabla([['Con la fórmula', `${miles(o.formula)} kcal`, 'Por tu cuerpo, tu día a día y tus entrenos'.replace(/tu /g, deMi() ? 'tu ' : 'su ').replace('tus', deMi() ? 'tus' : 'sus')], ['En reposo', `${miles(o.basal)} kcal`, 'Lo que gasta el cuerpo sin moverse'], ...(r.listo ? [['Medido hoy', `${miles(r.mezcla)} kcal`, `Con ${r.comida} días de comida y ${r.pesos} pesadas`]] : []), ...(Math.abs(ps.kcal) >= 20 ? [['Por los pasos', ps.kcal > 0 ? 'Más' : 'Menos', `Esta semana ${deMi() ? 'andas' : 'anda'} ${ps.kcal > 0 ? 'más' : 'menos'}, así que el cambio puede ser más rápido`]] : [])])}
    ${datosDe(['Día', 'Gasto'], [...xs].reverse().map(x => [corta(x.f), x.medido ? miles(x.k) : 'En pausa']))}`;
  }

  // ——— Objetivo
  function vObjetivo() {
    const t = cab('Objetivo'), { p, o } = c(); if (p.simple) return sinPeso(t);
    const k = c().camino(), boton = `<div class="botones"><button type="button" class="b" data-a="pgmeta">${RANGO[p.objetivo] ? 'Cambiar el ritmo o el peso' : k.m ? 'Cambiar el objetivo' : 'Poner un objetivo'}</button></div>`, avisos = o.avisos.map(a => `<p class="nota-b">${esc(a)}</p>`).join('');
    const g = Math.abs(o.ritmo) < .02 ? 'Sin cambiar de peso' : `${o.ritmo < 0 ? 'Bajar' : 'Subir'} ${dec2(Math.abs(o.ritmo))} kg a la semana`;
    if (!k.m) return `${t}<section><h2>${OBJ[p.objetivo]}</h2><p>${g}, con ${miles(o.kcal)} kcal al día. Pon el peso al que ${deMi() ? 'quieres' : 'quiere'} llegar y saldrán la fecha y el camino, semana a semana.</p></section>${avisos}${boton}`;
    if (k.mant) { const mx = 1.4, x = Math.max(-1, Math.min(1, k.lejos / mx)); return `${t}<section>${num(dec1(k.ahora), 'kg', `Para mantenerse en ${dec1(k.m.kg)}`)}</section><div class="grafica"><div class="dial" role="img" aria-label="A ${dec1(k.lejos)} kilos del peso elegido"><i style="left:${(50 + x * 50).toFixed(1)}%"></i></div><p class="suave peq">La zona verde llega a 0,7 kg por arriba y por abajo. Dentro no se cambia nada: es agua y digestión.</p></div><section><p>${o.corrige ? `Ahora ${deMi() ? 'estás' : 'está'} ${dec1(Math.abs(k.lejos))} kg por ${k.lejos > 0 ? 'encima' : 'debajo'}, así que las calorías ${k.lejos > 0 ? 'bajan' : 'suben'} un poco, hasta ${miles(o.kcal)}, para volver sin prisa.` : `${deMi() ? 'Vas' : 'Va'} bien: ${miles(o.kcal)} kcal al día, lo mismo que ${deMi() ? 'gastas' : 'gasta'}.`}</p></section>${avisos}${boton}`; }
    const ss = k.semanas, r = P.ritmo(c().h().todos, hoy());
    return `${t}<section>${num(`${Math.round(k.hecho * 100)}`, '%', `${dec1(Math.abs(k.ahora - k.m.de))} de ${dec1(Math.abs(k.total))} kg`)}<div class="progreso alta2" style="margin-top:10px" aria-hidden="true"><i style="transform:scaleX(${k.hecho.toFixed(3)})"></i></div><div class="extremos"><span>${dec1(k.m.de)} kg</span><span>${dec1(k.m.kg)} kg</span></div></section>
    ${k.listo ? `<div class="nota-b"><p><b>Objetivo conseguido.</b> Ahora toca mantenerlo.</p><button type="button" class="b" data-a="pgmantener">Mantener este peso</button></div>` : ''}
    ${ss.length > 1 ? `<section><h2>Semana a semana</h2>${barras('metas', { titulo: `Cambio de peso de cada semana, de ${dec1(k.m.de)} a ${dec1(k.ahora)} kilos`, suelta: true, xs: ss.map(x => ({ f: x.f, de: x.v - x.dif, v: x.v, dif: x.dif, claro: Math.sign(x.dif) !== Math.sign(k.total) })), niveles: [{ v: k.m.kg, t: 'Objetivo' }], fmt: dec1, dice: x => `Semana hasta el ${larga(x.f)}: ${mas(x.dif, dec2)} kg, hasta ${dec1(x.v)}.`, pie: `Cada barra es lo que ha cambiado la tendencia esa semana. Las claras van al revés de lo que ${deMi() ? 'buscas' : 'busca'}.` })}</section>` : ''}
    ${k.listo ? '' : tabla([['Fecha prevista', k.fecha ? conAnio(k.fecha) : 'Sin fecha', k.fecha ? `Falta${Math.round(k.dias / 7) > 1 ? 'n unas' : ''} ${semanas(k.dias)}` : o.avisos.length ? 'Ahora mismo no se recorta comida' : ''], ['Ritmo del plan', g], ...(r === null ? [] : [['Ritmo real', `${mas(r, dec2)} kg a la semana`, 'Los últimos 20 días']]), ['Calorías, como tope', `${miles(o.kcal)} kcal al día`]])}
    ${avisos}<p class="suave">Si una semana sale peor, no se recorta más para compensar: solo se mueve la fecha.</p>${boton}`;
  }
  function pMeta() {
    const { q, p } = c(), ahora = Math.round((tendencia(p.pesos).at(-1)?.t ?? p.peso) * 10) / 10, min = Math.ceil(18.5 * (p.altura / 100) ** 2 * 10) / 10; let obj = p.objetivo, pct = ritmoDe(p) || .5;
    abre('Objetivo', `<form id="fmeta" novalidate style="display:grid;gap:22px"><fieldset class="op alto"><legend>¿Qué ${deMi() ? 'buscas' : 'busca'}?</legend>${Object.entries(OBJ).map(([v, n]) => `<label><input type="radio" name="obj" value="${v}" ${v === obj ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>
    <div id="mkg">${campo('mpeso', 'Peso al que llegar', 'kg', coma(p.meta?.kg), `placeholder="${kg(ahora)}"`)}<p class="suave" style="margin-top:6px">Ahora: ${dec1(ahora)} kg de tendencia.</p></div>
    <div id="mrit" class="campo mando">${mandoRitmo(RANGO[obj] ? obj : 'perder', pct, ahora, 'mpct')}</div>${ERR}<div class="previa" id="mprev" aria-live="polite"></div></form>`, '<button type="submit" form="fmeta" class="b">Guardar</button>');
    const f = $('#fmeta', panel), r = $('#mpct', panel), kgs = () => leeNum($('#mpeso', panel).value);
    const nuevo = () => { const x = { ...conRitmo(p, obj, pct), peso: Math.abs(ahora - p.peso) >= 1 ? ahora : p.peso }, m = kgs(); delete x.meta; if (m > 0 && obj !== 'recomponer') x.meta = { kg: Math.round(m * 10) / 10, de: p.meta && p.objetivo === obj && p.meta.kg === m ? p.meta.de : ahora, f: p.meta && p.objetivo === obj && p.meta.kg === m ? p.meta.f : hoy() }; return x; };
    const ver = cambio => {
      const g = RANGO[obj]; $('#mrit', panel).hidden = !g; $('#mkg', panel).hidden = obj === 'recomponer'; if (g) { r.min = g.min; r.max = g.max; if (cambio) pct = ritmoDe(p, obj); r.value = pct; mueveRitmo(r, obj, pct, ahora); }
      const x = nuevo(), d = x.meta && (obj === 'perder' ? x.meta.kg < ahora : x.meta.kg > ahora) ? llegada(x, ahora) : null;
      $('#mprev', panel).innerHTML = `${cifrasDe({ ...x, antes: p.prog }, deMi())}<p>${d ? `Llegada prevista: <b>${conAnio(M.sumaDias(hoy(), d))}</b>, en ${Math.round(d / 7) > 1 ? 'unas ' : ''}${semanas(d)}.` : RANGO[obj] ? 'Pon el peso y saldrá la fecha.' : obj === 'mantener' ? 'Si te alejas más de 0,7 kg del peso elegido, las calorías se corrigen solas.' : 'Un déficit pequeño: el peso baja despacio mientras se gana músculo.'}</p>`;
    };
    f.oninput = ev => { if (ev.target.name === 'obj') { obj = ev.target.value; ver(true); } else { if (ev.target === r) pct = +r.value; $('#ferr', panel).textContent = ''; ver(); } };
    envia('fmeta', () => {
      const m = kgs(), hay = !Number.isNaN(m); if (obj !== 'recomponer' && hay && !(m >= 35 && m <= 250)) return falla('Escribe el peso en kilos, entre 35 y 250.', 'mpeso');
      if (hay && obj === 'perder' && m >= ahora) return falla(`Para perder, tiene que ser menos de ${dec1(ahora)} kg.`, 'mpeso'); if (hay && obj === 'ganar' && m <= ahora) return falla(`Para ganar, tiene que ser más de ${dec1(ahora)} kg.`, 'mpeso');
      if (hay && obj !== 'ganar' && obj !== 'recomponer' && m < min) return falla(`Es muy poco para ${deMi() ? 'tu' : 'su'} altura. Lo mínimo sano son ${dec1(min)} kg.`, 'mpeso');
      const x = nuevo(); cierra(); cambia(() => { q.perfil = x; return recalcula(); }, conMenu('Objetivo guardado'));
    });
    ver();
  }
  const mantener = () => { const { q, p } = c(), kgm = p.meta?.kg; if (kgm) cambia(() => { const x = { ...p, objetivo: 'mantener', meta: { kg: kgm, de: kgm, f: hoy() } }; delete x.pct; q.perfil = x; return recalcula(); }, conMenu('Objetivo cambiado a mantenerse')); };

  // ——— Balance
  function vBalance() {
    const t = cab('Balance de energía'), { p } = c(); if (p.simple) return sinPeso(t);
    const alGasto = `<ul class="filas"><li><button type="button" class="fila" data-a="pgir" data-p="gasto"><span><b>${deMi() ? 'Tu gasto' : 'Su gasto'}</b><small>${miles(c().o.gasto)} kcal al día. ${estadoGasto()}</small></span>${ico('sigue')}</button></li></ul>`;
    const n = Math.min(rango, 180), b = P.balance(c().h(rango), contra, rango, hoy()), con = contra === 'gasto' ? 'el gasto' : 'el tope';
    return `${t}<p class="suave">Lo que ${deMi() ? 'comes' : 'come'} menos lo que ${contra === 'gasto' ? deMi() ? 'gastas' : 'gasta' : 'marca el plan'}.</p>${grupo('pgcontra', contra, [['gasto', 'Frente al gasto'], ['tope', 'Frente al tope']], 'Comparar con')}${rangos()}
    ${b.ds.length ? `<section>${num(mas(b.dif), 'kcal al día', b.dif < 0 ? `De media, por debajo ${contra === 'gasto' ? 'del gasto' : 'del tope'}` : `De media, por encima ${contra === 'gasto' ? 'del gasto' : 'del tope'}`)}</section>
    ${barras('balance', { titulo: `Diferencia de cada día con ${con}`, xs: b.ds.map(x => ({ f: x.f, v: x.come - x.frente, come: x.come, frente: x.frente })), fmt: miles, dice: x => `${larga(x.f)}: ${miles(x.come)} comidas y ${miles(x.frente)} de ${contra === 'gasto' ? 'gasto' : 'tope'}, ${mas(x.v)} kcal.`, pie: 'Por debajo de la línea, menos de lo que toca. Toca para ver cada día.' })}
    ${tabla([['Comido, de media', `${miles(b.come)} kcal`], [contra === 'gasto' ? 'Gastado, de media' : 'Tope, de media', `${miles(b.frente)} kcal`], ...(contra === 'gasto' ? [['Equivale a', `${mas(b.dif * 7 / KG, dec2)} kg a la semana`]] : []), ['Días contados', b.ds.length, 'Solo los que están completos']])}${alGasto}
    ${datosDe(['Día', 'Comido', contra === 'gasto' ? 'Gasto' : 'Tope', 'Diferencia'], [...b.ds].reverse().map(x => [corta(x.f), miles(x.come), miles(x.frente), mas(x.come - x.frente)]))}` : sinDias() + alGasto}`;
  }
  const sinDias = () => '<p>Todavía no hay días completos. El menú cuenta solo; si comes fuera, apúntalo en el contador y ese día entrará aquí.</p><div class="botones"><button type="button" class="b sec" data-a="contador">Abrir el contador</button></div>';

  // ——— Calorías y macros
  const MAC = [['kcal', 'Calorías', 'kcal'], ['p', 'Proteína', 'g'], ['h', 'Hidratos', 'g'], ['g', 'Grasa', 'g']];
  function vNutricion() {
    const { q, z, o } = c(), queda = !!z.ver.queda, k = K.cuenta(e(), q, hoy(), hoy()), [cl, n, u] = MAC[dato], xs = c().h(rango).comido, ok = xs.filter(x => x.ok), meta = [o.kcal, o.prot, o.hid, o.grasa], m = [k.meta.kcal, k.meta.prot, k.meta.hid, k.meta.grasa];
    const kcal = m[0] - k.comido[0], mac = (i, t) => { const r = m[i] - k.comido[i]; return queda ? `<div class="mac"><b>${t}</b><span><strong>${miles(Math.abs(r))}</strong> g ${r < 0 ? 'de más' : ''}</span>${linea2(r / m[i])}</div>` : barra(t, k.comido[i], m[i], k.queda[i]); };
    return `${cab(deMi() ? 'Lo que has comido' : 'Lo que ha comido')}<section class="conta"><div class="cab"><h2>Hoy</h2>${grupo('pgqueda', queda ? 1 : 0, [[0, 'Comido'], [1, 'Lo que queda']], 'Qué se ve')}</div>${num(miles(queda ? Math.abs(kcal) : k.comido[0]), 'kcal', queda ? kcal < 0 ? 'De más' : 'Por comer hoy' : `De ${miles(m[0])}`)}<div class="tres">${mac(1, 'Proteína')}${mac(2, 'Hidratos')}${mac(3, 'Grasa')}</div></section>
    ${ok.length ? `<h2>Historial</h2>${grupo('pgdato', dato, MAC.map((x, i) => [i, x[1]]), 'Dato')}${rangos()}
    <section>${num(miles(media(ok, cl)), `${u} al día`, `Media de ${ok.length} ${ok.length === 1 ? 'día completo' : 'días completos'}. Objetivo, ${miles(meta[dato])}`)}</section>
    ${barras('macros', { titulo: `${n} de cada día`, xs: xs.map(x => ({ f: x.f, v: x[cl], claro: !x.ok })), niveles: [{ v: meta[dato], t: 'Objetivo' }], fmt: miles, dice: x => `${larga(x.f)}: ${miles(x.v)} ${u}${x.claro ? ', sin apuntar del todo' : ''}.`, pie: xs.length > ok.length ? 'Las barras claras son días sin apuntar del todo y no cuentan en la media.' : 'Toca una barra para ver el día.' })}
    <section><h2>De media, frente al objetivo</h2>${tabla(MAC.map(([a, b, u], i) => [b, `${miles(media(ok, a))} de ${miles(meta[i])} ${u}`, `${Math.round(media(ok, a) / meta[i] * 100)} %`]))}</section>
    ${datosDe(['Día', 'kcal', 'Prot.', 'Hid.', 'Grasa'], [...xs].reverse().map(x => [corta(x.f) + (x.ok ? '' : ' *'), miles(x.kcal), miles(x.p), miles(x.h), miles(x.g)]))}` : sinDias()}`;
  }

  // ——— Vitaminas y minerales
  const refe = k => referencia(k, { ...c().p, edad: c().p.edad || 40 }, c().o.kcal, c().z.ver.micro?.[k]);
  const valor = (ds, k) => ds.length ? ds.reduce((a, d) => a + P.totalDe(d, k), 0) / ds.length : 0;
  const ESTADO = { bajo: 'Bajo', corto: 'Algo corto', bien: 'Bien', alto: 'Alto', nada: '' }, estado = (v, r) => { const s = punto(v, r); return s === 'bien' && (r.obj || r.min) ? 'Cubierto' : ESTADO[s]; }, marca = (v, r) => `${punto(v, r) === 'bien' ? ico('ok') : ''}${estado(v, r)}`; // sin porcentaje: un 230 % parecía pasarse
  const barraN = (v, r) => { const t = r.obj || r.max || r.min; return t ? linea2(v / t) : ''; };
  const lineaN = (k, ds) => { const n = NUTRIENTE[k], v = valor(ds, k), r = refe(k), s = punto(v, r); return `<li><button type="button" class="fila nut ${s}" data-a="pgmicro" data-k="${k}"><span><b>${n.n}</b><small>${cant(v, n.u)}${s === 'bien' && r.obj ? ' al día' : r.obj ? ` de ${cant(r.obj, n.u)}` : r.max ? `, máximo ${cant(r.max, n.u)}` : ''}</small>${barraN(v, r)}</span><em>${marca(v, r)}</em>${ico('sigue')}</button></li>`; };
  function fMicros() {
    const ds = c().micros(7), ks = c().z.ver.fijos || FIJOS0;
    return `<button type="button" class="ficha ancha" data-a="pgir" data-p="micros"><small>Vitaminas y minerales</small>${ds.length && ks.length ? `<span class="fijos">${ks.map(k => { const v = valor(ds, k), r = refe(k), s = punto(v, r); return `<span class="mac nut ${s}"><b>${NUTRIENTE[k].n.replace(/ \(.*/, '')}</b><span><strong>${s === 'nada' ? cant(v, NUTRIENTE[k].u) : marca(v, r)}</strong></span>${barraN(v, r)}</span>`; }).join('')}</span><span>Media de los últimos 7 días</span>` : `<b>${ds.length ? '27 nutrientes' : 'Sin datos'}</b><span>${ds.length ? 'Fija aquí los que quieras' : 'Hacen falta días completos'}</span>`}</button>`;
  }
  function vMicros() {
    const ds = c().micros(nmic), fijos = c().z.ver.fijos || FIJOS0;
    return `${cab('Vitaminas y minerales')}${grupo('pgnmic', nmic, [[1, 'Hoy'], [7, '7 días'], [30, '30 días']], 'Periodo')}
    ${ds.length ? `<p class="suave">${nmic === 1 ? 'Lo comido hoy más lo que queda del menú.' : `Media de ${ds.length} ${ds.length === 1 ? 'día completo' : 'días completos'}.`} Toca uno para ver de dónde sale.</p>${fijos.length ? `<section><h2>Fijados en el panel</h2><ul class="filas">${fijos.map(k => lineaN(k, ds)).join('')}</ul></section>` : ''}${GRUPOS_N.map(([g, t]) => { const xs = NUTRIENTES.filter(n => n.g === g && !fijos.includes(n.k)); return xs.length ? `<section><h2>${t}</h2><ul class="filas">${xs.map(n => lineaN(n.k, ds)).join('')}</ul></section>` : ''; }).join('')}
    <p class="suave">Son valores aproximados del alimento sin cocinar. Los objetivos son los de la EFSA, la autoridad europea. Un día bajo no importa: cuenta la media de varias semanas. Lo que se apunta a mano o en restaurantes no trae vitaminas, así que esos días solo cuentan si es una parte pequeña.</p>` : sinDias()}`;
  }
  function vMicro() {
    const n = NUTRIENTE[mk], ds = c().micros(nmic === 1 ? 7 : nmic), hoyD = c().micros(1), usa = ds.length ? ds : hoyD, v = valor(usa, mk), r = refe(mk), s = estado(v, r), a = P.aportan(usa, mk, 5), fijos = c().z.ver.fijos || FIJOS0, fijo = fijos.includes(mk), propio = c().z.ver.micro?.[mk];
    return `${cab(n.n, 'micros')}<section>${num(cant(v), n.u, `${ds.length ? `Media de ${ds.length} ${ds.length === 1 ? 'día' : 'días'}` : 'Hoy'}${s ? `. ${s}` : ''}`)}</section><p>${n.t}</p>
    ${ds.length > 1 ? barras('micro', { titulo: `${n.n} de cada día`, xs: ds.map(d => ({ f: d.f, v: P.totalDe(d, mk) })), niveles: [...(r.min ? [{ v: r.min, t: 'Mínimo' }] : []), ...(r.obj ? [{ v: r.obj, t: 'Objetivo' }] : []), ...(r.max && r.max < Math.max(v, r.obj) * 2.5 ? [{ v: r.max, t: 'Máximo' }] : [])], fmt: x => cant(x), dice: x => `${larga(x.f)}: ${cant(x.v, n.u)}.`, pie: 'Toca una barra para ver el día.' }) : ''}
    ${tabla([['Mínimo', r.min ? cant(r.min, n.u) : 'No hay', 'Por debajo, es fácil quedarse corto'], ['Objetivo', r.obj ? cant(r.obj, n.u) : 'No hay', 'Con llegar basta. Pasarlo no es malo'], ['Máximo', r.max ? cant(r.max, n.u) : 'No hay', 'Mejor no pasarlo a diario']])}
    <div class="botones"><button type="button" class="b sec" data-a="pgfija" aria-pressed="${fijo}">${fijo ? 'Quitar del panel' : 'Fijar en el panel'}</button><button type="button" class="b sec" data-a="pgmeta2">${propio ? 'Cambiar mis cifras' : 'Poner mis cifras'}</button></div>
    ${a.total ? `<section><h2>Lo que más aporta</h2>${tabla(a.alimentos.map(x => [ALIMENTOS[x.k].nombre, `${Math.round(x.parte * 100)} %`, `${cant(x.v, n.u)} al día`]))}</section><section><h2>En qué comidas</h2><ul class="puntos tabla momn">${a.momentos.map(x => `<li><span>${M.NOMBRE_MOMENTO[x.m]}${linea2(x.parte)}</span><b>${Math.round(x.parte * 100)} %</b></li>`).join('')}</ul></section>` : ''}
    ${datosDe(['Día', n.u], [...ds].reverse().map(d => [corta(d.f), cant(P.totalDe(d, mk))]))}`;
  }
  function pCifras() {
    const n = NUTRIENTE[mk], r = refe(mk), v = x => x ? coma(Math.round(x * 100) / 100) : '';
    abre(`${n.n}: mis cifras`, `<form id="fcif" novalidate style="display:grid;gap:16px">${campo('nmin', 'Mínimo', n.u, v(r.min))}${campo('nobj', 'Objetivo', n.u, v(r.obj))}${campo('nmax', 'Máximo', n.u, v(r.max))}<p class="suave">Deja en blanco lo que no quieras usar.</p>${ERR}</form>`, '<button type="button" class="b sec" data-x="igual">Recomendadas</button><button type="submit" form="fcif" class="b">Guardar</button>');
    $('[data-x=igual]', panel).onclick = () => { cierra(); apunta(z => { if (z.ver.micro) delete z.ver.micro[mk]; }, 'Cifras recomendadas'); };
    envia('fcif', () => { const xs = ['nmin', 'nobj', 'nmax'].map(k => $('#' + k, panel).value.trim() === '' ? 0 : leeNum($('#' + k, panel).value)); if (xs.some(x => !(x >= 0 && x <= 1e5))) return falla('Revisa los números.', 'nmin'); const [a, b, d] = xs; if (a && b && a > b || b && d && b > d || a && d && a > d) return falla('El mínimo va por debajo del objetivo y el máximo, por encima.', 'nmin'); cierra(); apunta(z => { (z.ver.micro ??= {})[mk] = xs; }, 'Cifras guardadas'); });
  }

  // ——— Hábitos
  function vHabitos() {
    const { q, p, z } = c(), h = P.habitos(q, z, hoy(), 30, f => M.enPausa(e(), f)), m = mes || hoy().slice(0, 7), uno = `${m}-01`, sig = M.sumaDias(uno, 32).slice(0, 7), n = M.entre(uno, `${sig}-01`), hueco = (M.fecha(uno).getDay() + 6) % 7, ciclo = z.ver.ciclo, cc = ciclo && P.ciclo(z, hoy());
    const nd = f => { const x = P.marcaDia(q, z, f); return (x.peso ? 1 : 0) + (x.comida ? 1 : 0); };
    const racha = (t, x, s) => `<li><span>${t}<small>${s}</small></span><b>${x.racha} ${x.racha === 1 ? 'semana' : 'semanas'}<small>La mejor, ${x.mejor}</small></b></li>`;
    return `${cab('Hábitos')}<ul class="puntos tabla rachas">${p.simple ? '' : racha('Pesarse', h.peso, 'Tres días a la semana o más')}${racha('Comida apuntada', h.comida, 'Cinco días completos a la semana o más')}</ul>
    <section><div class="navdia"><button type="button" class="redondo" data-a="pgmes" data-d="-1" aria-label="Mes anterior">${ico('atras')}</button><b aria-live="polite">${M.fecha(uno).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, x => x.toUpperCase())}</b><button type="button" class="redondo gira" data-a="pgmes" data-d="1" aria-label="Mes siguiente" ${m >= hoy().slice(0, 7) ? 'disabled' : ''}>${ico('atras')}</button></div>
    <div class="cal"><span aria-hidden="true">L</span><span aria-hidden="true">M</span><span aria-hidden="true">X</span><span aria-hidden="true">J</span><span aria-hidden="true">V</span><span aria-hidden="true">S</span><span aria-hidden="true">D</span>${Array.from({ length: n }, (_, i) => { const f = M.sumaDias(uno, i), x = P.marcaDia(q, z, f), extra = x.medidas || x.pasos, di = [x.peso && `${kg(x.peso)} kilos`, x.comida ? 'comida completa' : x.algo && 'comida a medias', x.regla && ciclo && 'regla', x.medidas && 'medidas', x.pasos && `${miles(x.pasos)} pasos`].filter(Boolean); return `<button type="button" data-a="pgdia" data-f="${f}" ${f > hoy() ? 'disabled' : ''} ${i ? '' : `style="grid-column:${hueco + 1}"`} class="${f === hoy() ? 'hoy ' : ''}${x.regla && ciclo ? 'regla' : ''}" aria-label="${larga(f)}${di.length ? `: ${di.join(', ')}` : ''}">${i + 1}<i>${x.peso ? '<u class="kp"></u>' : ''}${x.comida ? '<u class="kc"></u>' : ''}${extra ? '<u class="kx"></u>' : ''}</i></button>`; }).join('')}</div>
    <p class="suave ley">${p.simple ? '' : '<u class="kp"></u>Peso '}<u class="kc"></u>Comida <u class="kx"></u>Medidas o pasos${ciclo ? ' <u class="kr"></u>Regla' : ''}</p><p class="suave">Toca un día para apuntar o corregir.</p></section>
    <section><h2>Últimos 30 días</h2>${tabla([...(p.simple ? [] : [['Días con peso', `${h.peso.dias} de 30`]]), ['Días de comida completos', `${h.comida.dias} de 30`]])}</section>
    <section><h2>El último año</h2><div class="grafica">${anio(hoy(), nd)}<p class="suave peq">${p.simple ? 'Más oscuro, comida completa.' : 'Más oscuro, peso y comida; más claro, una de las dos cosas.'}</p></div></section>
    ${p.sexo === 'h' ? '' : `<section><h2>Ciclo menstrual</h2>${ciclo ? `<p>${cc.ultimo ? `La última regla empezó el ${larga(cc.ultimo)}, hace ${cuantosDias(cc.van)}.${cc.media ? ` El ciclo dura ${cc.media} días de media: la siguiente, hacia el ${larga(cc.siguiente)}.` : ''}` : 'Toca un día del calendario para marcar la regla.'}</p><p class="suave">En la gráfica del peso salen esos días, porque entonces es normal pesar algo más.</p>` : '<p class="suave">Si quieres, marca los días de regla en el calendario. Salen en la gráfica del peso, porque entonces es normal pesar algo más.</p>'}<div class="botones" style="margin-top:12px"><button type="button" class="b sec" data-a="pgciclo">${ciclo ? 'Dejar de verlo' : 'Activar'}</button></div></section>`}<p class="suave">${NOTA_FOTOS}</p>`;
  }
  function pDia(f) {
    const { q, p, z } = c(), x = P.marcaDia(q, z, f), viejo = M.entre(f, hoy()) > K.GUARDA - 15;
    abre(larga(f), `<ul class="filas">${p.simple ? '' : `<li><button type="button" class="fila" data-x="peso"><span><b>Peso</b><small>${x.peso ? `${kg(x.peso)} kg` : 'Sin apuntar'}</small></span>${ico('sigue')}</button></li>`}${viejo ? '' : `<li><button type="button" class="fila" data-x="comida"><span><b>Comida</b><small>${z.dias[f] ? `${miles(z.dias[f][0])} kcal${x.comida ? '' : ', falta algo por apuntar'}` : f === hoy() ? 'El día de hoy' : 'Sin apuntar'}</small></span>${ico('sigue')}</button></li>`}<li><button type="button" class="fila" data-x="medidas"><span><b>Medidas</b><small>${x.medidas ? `${Object.keys(x.medidas).length} apuntadas` : 'Sin apuntar'}</small></span>${ico('sigue')}</button></li><li><button type="button" class="fila" data-x="pasos"><span><b>Pasos</b><small>${x.pasos ? miles(x.pasos) : 'Sin apuntar'}</small></span>${ico('sigue')}</button></li></ul>${z.ver.ciclo ? `<button type="button" class="b sec" data-x="regla" aria-pressed="${x.regla}">${x.regla ? 'Quitar el día de regla' : 'Marcar como día de regla'}</button>` : ''}`);
    const on = (k, fn) => { const b = $(`[data-x=${k}]`, panel); if (b) b.onclick = fn; };
    on('peso', () => pPeso(f)); on('comida', () => { cierra(); verDia(f, quien().id); }); on('medidas', () => pMedidas(f)); on('pasos', () => pPasos(f));
    on('regla', () => { cierra(); apunta(z => { if (z.regla[f]) delete z.regla[f]; else z.regla[f] = 1; }, x.regla ? 'Día quitado' : 'Día marcado'); });
  }

  // ——— Medidas
  function vMedidas() {
    if (med) return vMedida();
    const { p, z } = c(), ks = elegidas(), fs = Object.keys(z.med), con = ks.map(k => [k, P.serieMedida(z, k)]), g = P.grasaCinta(p, P.medidasEn(z, hoy())), hace = f => f === hoy() ? 'hoy' : larga(f);
    return `${cab('Medidas')}<div class="botones"><button type="button" class="b" data-a="pgmedidas">${ico('mas')}Apuntar medidas</button><button type="button" class="b sec" data-a="pgcuales">Elegir cuáles</button></div>
    ${fs.length ? `<ul class="filas">${con.map(([k, s]) => { const u = s.at(-1), a = s[0]; return `<li><button type="button" class="fila" data-a="pgmedida" data-k="${k}"><span><b>${V.NOMBRE_MEDIDA[k]}</b><small>${u ? `${dec1(u.v)} ${V.unidadDe(k)}, ${hace(u.f)}` : 'Sin apuntar'}</small></span>${s.length > 1 ? `<em>${mas(u.v - a.v, dec1)} ${V.unidadDe(k)}</em>` : ''}${ico('sigue')}</button></li>`; }).join('')}</ul>` : '<p>Con una cinta métrica se ve lo que la báscula no enseña: si baja la cintura y el peso no, se está perdiendo grasa y ganando músculo. Mídete siempre igual, cada dos o cuatro semanas.</p>'}
    ${fs.length > 1 ? comparaM() : ''}
    <section><h2>Grasa corporal</h2>${g ? `${num(dec1(g), '%', 'Estimada con la cinta métrica')}<p class="suave">Puede fallar unos 3 o 4 puntos, pero siempre hacia el mismo lado: fíate del cambio más que del número.</p>${p.simple || p.grasa === g ? '' : `<div class="botones" style="margin-top:12px"><button type="button" class="b sec" data-a="pggrasa" data-v="${g}">Usarla en ${deMi() ? 'mis' : 'sus'} objetivos</button></div>`}` : `<p class="suave">${p.altura && p.sexo !== 'x' ? `Se calcula sola con ${p.sexo === 'h' ? 'el cuello y el abdomen' : 'el cuello, la cintura y la cadera'}.` : p.altura ? 'Para estimarla hace falta saber el sexo. Puedes apuntarla a mano si te la han medido.' : 'Para estimarla hace falta la altura.'}</p>`}</section><p class="suave">${NOTA_FOTOS}</p>`;
  }
  const fechasM = () => Object.keys(c().z.med).sort();
  const elegir = (idc, n, v, fs) => `<div class="campo"><label for="${idc}">${n}</label><select id="${idc}" class="s" data-pg="${idc}">${fs.map(f => `<option value="${f}" ${f === v ? 'selected' : ''}>${corta(f)} ${f.slice(0, 4)}</option>`).join('')}</select></div>`;
  function comparaM() {
    const { z } = c(), fs = fechasM(), a = fs.includes(par[0]) ? par[0] : fs[0], b = fs.includes(par[1]) ? par[1] : fs.at(-1), A = P.medidasEn(z, a), B = P.medidasEn(z, b), ks = V.MEDIDAS.map(x => x[0]).filter(k => A[k] && B[k]);
    return `<section><h2>Comparar dos días</h2><div class="campos dosc">${elegir('cma', 'Antes', a, fs)}${elegir('cmb', 'Después', b, fs)}</div>${tabla(ks.map(k => [V.NOMBRE_MEDIDA[k], `${mas(B[k] - A[k], dec1)} ${V.unidadDe(k)}`, `De ${dec1(A[k])} a ${dec1(B[k])}`]))}</section>`;
  }
  function vMedida() {
    const s = P.serieMedida(c().z, med), u = V.unidadDe(med), n = V.NOMBRE_MEDIDA[med];
    return `${cab(n, 'medidas')}${s.length ? `<section>${num(dec1(s.at(-1).v), u, larga(s.at(-1).f))}</section>${s.length > 1 ? linea('medida', { titulo: `${n}, de ${dec1(s[0].v)} a ${dec1(s.at(-1).v)}`, linea: s, puntos: s, desde: s[0].f, hasta: s.at(-1).f, fmt: dec1, dice: x => `${larga(x.f)}: ${dec1(x.v)} ${u}.`, pie: `${mas(s.at(-1).v - s[0].v, dec1)} ${u} desde el ${larga(s[0].f)}.` }) : ''}${datosDe(['Día', u], [...s].reverse().map(x => [conAnio(x.f), dec1(x.v)]))}` : '<p class="suave">Todavía no hay ninguna.</p>'}<div class="botones"><button type="button" class="b" data-a="pgmedidas">${ico('mas')}Apuntar</button></div>`;
  }
  function pMedidas(f = hoy()) {
    const { z } = c(), ks = elegidas(), otras = V.MEDIDAS.map(x => x[0]).filter(k => !ks.includes(k)), c1 = k => campo('m_' + k, V.NOMBRE_MEDIDA[k], V.unidadDe(k), coma(z.med[f]?.[k]), `placeholder="${P.serieMedida(z, k).at(-1) ? dec1(P.serieMedida(z, k).at(-1).v) : ''}"`);
    abre('Apuntar medidas', `<form id="fmed" novalidate style="display:grid;gap:18px">${cFecha(f, 'Día')}<div class="campos dosc">${ks.map(c1).join('')}</div>${otras.length ? `<details class="plega"><summary>Más medidas</summary><div class="campos dosc">${otras.map(c1).join('')}</div></details>` : ''}${ERR}<p class="suave">Con la cinta recta y sin apretar, y siempre a la misma hora. Deja en blanco lo que no midas.</p></form>`, '<button type="submit" form="fmed" class="b">Guardar</button>');
    const dia = $('#fdia', panel); dia.onchange = () => { for (const [k] of V.MEDIDAS) $('#m_' + k, panel).value = coma(z.med[dia.value]?.[k]); };
    envia('fmed', () => {
      const d = leeFecha(dia), m = {}; if (!d) return falla('Elige un día que ya haya llegado.', 'fdia');
      for (const [k, n] of V.MEDIDAS) { const i = $('#m_' + k, panel); if (i.value.trim() === '') continue; const v = Math.round(leeNum(i.value) * 10) / 10, [a, b] = k === 'grasa' ? [3, 60] : [10, 250]; if (!(v >= a && v <= b)) { const de = i.closest('details'); if (de) de.open = true; return falla(`${n}: escribe un número entre ${a} y ${b}.`, 'm_' + k); } m[k] = v; }
      if (!Object.keys(m).length && !z.med[d]) return falla('Escribe al menos una medida.', 'm_' + ks[0]);
      cierra(); apunta(z => { if (Object.keys(m).length) z.med[d] = m; else delete z.med[d]; }, 'Medidas guardadas');
    });
  }
  function pCuales() {
    const ks = elegidas();
    abre('Elegir medidas', `<form id="fcual"><fieldset class="op"><legend class="oculto">Medidas</legend>${V.MEDIDAS.map(([k, n]) => `<label><input type="checkbox" name="${k}" ${ks.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</fieldset></form>`, '<button type="submit" form="fcual" class="b">Guardar</button>');
    envia('fcual', f => { const xs = V.MEDIDAS.map(x => x[0]).filter(k => f.elements[k].checked); if (!xs.length) return aviso('Elige al menos una.'); cierra(); apunta(z => { z.ver.medidas = xs; }, 'Medidas elegidas'); });
  }

  // ——— Fotos
  let galeria = null, dueno = '', urls = {}, parF = [], vistaF = 'frente';
  const suelta = () => { for (const u of Object.values(urls)) URL.revokeObjectURL(u); urls = {}; };
  const hueca = (f, v, et) => `<span class="ff" data-f="${f}" data-v="${v}" data-et="${et}"></span>`;
  function vFotos() {
    if (dueno !== quien().id) { galeria = null; suelta(); dueno = quien().id; }
    const boton = `<div class="botones"><button type="button" class="b" data-a="pgfoto">${ico('mas')}Añadir fotos</button></div>`;
    if (!galeria) { const de = dueno; V.fotosDe(de).then(xs => { if (de === dueno) { galeria = xs; if (pag === 'fotos' && visible()) pinta(); } }).catch(() => { galeria = []; aviso('Este navegador no deja guardar fotos.'); }); return `${cab('Fotos')}<p class="suave">Abriendo…</p>`; }
    const conDos = V.VISTAS.map(x => x[0]).filter(v => galeria.filter(x => x.v === v).length > 1); if (conDos.length && !conDos.includes(vistaF)) vistaF = conDos[0];
    const ds = [...new Set(galeria.map(x => x.f))], con = galeria.filter(x => x.v === vistaF).map(x => x.f), a = con.includes(parF[0]) ? parF[0] : con.at(-1), b = con.includes(parF[1]) ? parF[1] : con[0], vs = V.VISTAS.filter(([v]) => galeria.filter(x => x.v === v).length > 1);
    return `${cab('Fotos')}${boton}${ds.length ? '' : '<p>Una foto cada dos o cuatro semanas, con la misma luz, a la misma distancia y con ropa parecida. En el espejo no se nota el cambio; en dos fotos juntas, sí.</p>'}
    ${vs.length ? `<section><h2>Antes y después</h2>${vs.length > 1 ? grupo('pgvistaf', vistaF, vs, 'Postura') : ''}${con.length > 1 ? `<div class="campos dosc" style="margin-top:12px">${elegir('cfa', 'Antes', a, [...con].reverse())}${elegir('cfb', 'Después', b, [...con].reverse())}</div><div class="antes">${hueca(a, vistaF, `Antes, ${conAnio(a)}`)}${hueca(b, vistaF, `Después, ${conAnio(b)}`)}</div><div class="botones"><button type="button" class="b sec" data-a="pgtarjeta" data-f="${a}" data-g="${b}">${ico('enviar')}Hacer una imagen</button></div>` : ''}</section>` : ''}
    ${ds.map(f => { const w = pesoEn(f); return `<section><h2>${conAnio(f)}</h2>${w ? `<p class="suave">${dec1(w)} kg de tendencia</p>` : ''}<div class="galeria">${V.VISTAS.filter(([v]) => galeria.some(x => x.f === f && x.v === v)).map(([v, n]) => `<button type="button" data-a="pgverfoto" data-f="${f}" data-v="${v}" aria-label="Ver la foto ${minus(n)}">${hueca(f, v, n)}</button>`).join('')}</div></section>`; }).join('')}<p class="suave">${NOTA_FOTOS} Tampoco van en la copia de seguridad: guarda aparte las que quieras conservar.</p>`;
  }
  const pesoEn = f => { const t = tendencia(quien().perfil.pesos || []).filter(x => x.f <= f).at(-1); return t && M.entre(t.f, f) <= 14 ? t.t : null; };
  // Las fotos se ponen después de dibujar la pantalla
  async function tras(d = app) {
    for (const s of d.querySelectorAll('.ff:empty')) { const { f, v, et } = s.dataset, k = `${dueno}|${f}|${v}`; try { if (!urls[k]) { const b = await V.leeFoto(dueno, f, v); if (!b) continue; urls[k] = URL.createObjectURL(b); } if (s.isConnected && !s.firstChild) { const i = new Image(); i.src = urls[k]; i.alt = et; s.append(i); } } catch {} }
  }
  // Se guardan más pequeñas y sin los datos de dónde se hicieron
  async function encoge(fich) {
    const im = await createImageBitmap(fich).catch(() => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(fich); })), an = im.width, al = im.height, r = Math.min(1, 1440 / Math.max(an, al)), cv = document.createElement('canvas'); cv.width = Math.round(an * r); cv.height = Math.round(al * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    return new Promise((ok, mal) => cv.toBlob(b => b ? ok(b) : mal(new Error('foto')), 'image/jpeg', .84));
  }
  function pFoto(f = hoy()) {
    const nuevas = {};
    abre('Añadir fotos', `<form id="ffoto" novalidate style="display:grid;gap:18px">${cFecha(f, 'Día')}<div class="galeria poner">${V.VISTAS.map(([v, n]) => `<label class="pon"><input type="file" accept="image/*" data-v="${v}"><span class="ff nueva"></span><b>${n}</b></label>`).join('')}</div>${ERR}<p class="suave">No hacen falta las tres. ${NOTA_FOTOS}</p></form>`, '<button type="submit" form="ffoto" class="b">Guardar</button>');
    panel.querySelectorAll('[type=file]').forEach(i => { i.onchange = async () => { const x = i.files[0]; if (!x) return; try { const b = nuevas[i.dataset.v] = await encoge(x), m = new Image(); m.src = URL.createObjectURL(b); m.alt = 'Elegida'; i.nextElementSibling.replaceChildren(m); $('#ferr', panel).textContent = ''; } catch { $('#ferr', panel).textContent = 'Esa foto no se puede abrir. Prueba con otra.'; } }; });
    envia('ffoto', async () => {
      const d = leeFecha($('#fdia', panel)), xs = Object.entries(nuevas); if (!d) return falla('Elige un día que ya haya llegado.', 'fdia'); if (!xs.length) return falla('Elige al menos una foto.', '');
      try { for (const [v, b] of xs) await V.ponFoto(quien().id, d, v, b); navigator.storage?.persist?.(); cierra(); galeria = null; suelta(); pinta(); aviso(xs.length === 1 ? 'Foto guardada' : 'Fotos guardadas'); } catch { falla('No se ha podido guardar. Libera espacio en el móvil.', ''); }
    });
  }
  function pVerFoto(f, v) {
    const n = V.VISTAS.find(x => x[0] === v)[1];
    abre(conAnio(f), `<div class="una">${hueca(f, v, n)}</div>`, '<button type="button" class="b tx peligro" data-x="borra">Borrar</button><button type="button" class="b sec" data-x="envia">Compartir</button>'); tras(panel);
    $('[data-x=borra]', panel).onclick = async () => { const b = await V.leeFoto(dueno, f, v), de = dueno; await V.quitaFoto(de, f, v); cierra(); galeria = null; suelta(); pinta(); aviso('Foto borrada', 'Deshacer', async () => { await V.ponFoto(de, f, v, b); galeria = null; pinta(); }); };
    $('[data-x=envia]', panel).onclick = async () => { const b = await V.leeFoto(dueno, f, v); if (b) entrega(b, `mydiet-${f}.jpg`); };
  }
  async function pTarjeta(a, b) {
    const wa = pesoEn(a), wb = pesoEn(b); let con = false;
    abre('Antes y después', `<canvas id="tarj" width="1080" height="900" role="img" aria-label="Las dos fotos juntas"></canvas>${wa && wb ? '<fieldset class="op"><legend class="oculto">Opciones</legend><label><input type="checkbox" id="tpeso">Poner el peso</label></fieldset>' : ''}`, '<button type="button" class="b" data-x="envia">Compartir o guardar</button>');
    const cv = $('#tarj', panel), g = cv.getContext('2d'), xs = await Promise.all([a, b].map(async f => { const i = new Image(); i.src = URL.createObjectURL(await V.leeFoto(dueno, f, vistaF)); await i.decode(); return i; }));
    const pon = () => { g.fillStyle = '#F7F6F2'; g.fillRect(0, 0, 1080, 900); xs.forEach((im, i) => { const x = 20 + i * 530, w = 510, h = 740, r = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / r, sh = h / r; g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, 20, w, h); g.fillStyle = '#1B2420'; g.font = '600 38px system-ui, sans-serif'; g.fillText(corta(i ? b : a) + ' ' + (i ? b : a).slice(0, 4), x, 818); if (con) { g.font = '400 34px system-ui, sans-serif'; g.fillText(`${dec1(i ? wb : wa)} kg`, x, 868); } }); };
    pon(); const t = $('#tpeso', panel); if (t) t.onchange = () => { con = t.checked; pon(); };
    $('[data-x=envia]', panel).onclick = () => cv.toBlob(x => entrega(x, `mydiet-${b}.jpg`), 'image/jpeg', .9);
  }
  // En el móvil se abre el menú de compartir, que también deja guardar en Archivos; en el ordenador se descarga
  async function entrega(blob, nom) {
    const fich = new File([blob], nom, { type: blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fich] })) { try { await navigator.share({ files: [fich] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ——— Pasos
  function vPasos() {
    const x = c().pasos(), xs = x.xs.filter(y => y.f > M.sumaDias(hoy(), -rango)), sube = x.semana !== null && x.antes !== null ? x.semana - x.antes : null;
    return `${cab('Pasos')}<section>${num(x.semana === null ? '—' : miles(x.semana), 'pasos al día', x.semana === null ? 'Sin datos de los últimos 7 días' : 'Media de los últimos 7 días')}</section>${xs.length > 1 ? `${rangos()}${barras('pasos', { titulo: 'Pasos de cada día', xs: xs.map(y => ({ f: y.f, v: y.n })), fmt: v => v >= 1000 ? `${deci(v / 1000)} k` : miles(v), dice: y => `${larga(y.f)}: ${miles(y.v)} pasos.`, pie: 'Toca una barra para ver el día.' })}` : ''}
    <div class="botones"><button type="button" class="b" data-a="pgpasos">${ico('mas')}Apuntar pasos</button></div>${sube === null ? '' : `<p>${Math.abs(sube) < 500 ? 'Más o menos como las tres semanas de antes.' : `${miles(Math.abs(sube))} pasos ${sube > 0 ? 'más' : 'menos'} al día que las tres semanas de antes.`}</p>`}
    <p class="suave">Los pasos no suman calorías: ya están dentro del gasto medido. Sirven para que, si cambias de costumbres, los objetivos se adapten antes. El móvil no deja que una web lea los pasos por su cuenta, así que se apuntan a mano: están en Salud, en el iPhone, o en Google Fit.</p>${datosDe(['Día', 'Pasos'], [...xs].reverse().map(y => [corta(y.f), miles(y.n)]))}`;
  }
  function pPasos(f = M.sumaDias(hoy(), -1)) {
    const { z } = c(), l = Array.from({ length: 7 }, (_, i) => M.sumaDias(f, -i)), nom = d => M.fecha(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }).replace(/^./, x => x.toUpperCase());
    abre('Apuntar pasos', `<form id="fpas" novalidate style="display:grid;gap:12px">${l.map(d => `<div class="campo enlinea"><label for="p_${d}">${nom(d)}</label><input id="p_${d}" inputmode="numeric" autocomplete="off" value="${z.pasos[d] ?? ''}"></div>`).join('')}${ERR}</form>`, '<button type="submit" form="fpas" class="b">Guardar</button>');
    envia('fpas', () => { const r = {}; for (const d of l) { const v = $('#p_' + d, panel).value.replace(/[.\s]/g, ''); if (v === '') { r[d] = null; continue; } if (!(/^\d+$/.test(v) && +v <= 150000)) return falla('Escribe los pasos sin decimales.', 'p_' + d); r[d] = +v; } cierra(); apunta(z => { for (const d in r) if (r[d] === null) delete z.pasos[d]; else z.pasos[d] = r[d]; }, 'Pasos guardados'); });
  }

  // ——— Estrategia
  const kcalDia = (p, i) => objetivoDia(p, i).kcal;
  function vEstrategia() {
    const { q, p, o } = c(), g = x => x / o.kcal * 100, por = x => p.simple ? '' : `, ${deci(Math.round(x / p.peso * 10) / 10)} g por kilo`, prog = p.prog || '', fila = (a, t, s, d = '') => `<li><button type="button" class="fila" data-a="${a}" ${d}><span><b>${t}</b><small>${s}</small></span>${ico('sigue')}</button></li>`, max = Math.max(...M.DIAS.map((_, i) => kcalDia(p, i)));
    return `${cab(pag === 'plan' ? 'Calorías y macros' : 'Estrategia')}<section>${num(miles(o.kcal), 'kcal al día', 'Tope, de media en la semana')}${tabla([['Proteína', `${miles(o.prot)} g`, `${Math.round(g(o.prot * 4))} % de la energía${por(o.prot)}`], ['Hidratos', `${miles(o.hid)} g`, `${Math.round(g(o.hid * 4))} % de la energía${por(o.hid)}`], ['Grasa', `${miles(o.grasa)} g`, `${Math.round(g(o.grasa * 9))} % de la energía${por(o.grasa)}`]])}</section>${o.avisos.map(a => `<p class="nota-b">${esc(a)}</p>`).join('')}
    <section><h2>Cada día</h2><div class="grafica"><div class="semk">${M.DIAS.map((d, i) => `<span><small>${miles(kcalDia(p, i))}</small><i style="height:${(kcalDia(p, i) / max * 74).toFixed(0)}px"></i><b aria-label="${d}">${'LMXJVSD'[i]}</b></span>`).join('')}</div></div></section>
    <ul class="filas">${p.simple ? '' : fila('pgmeta', 'Objetivo', `${OBJ[p.objetivo]}${p.meta ? `, ${dec1(p.meta.kg)} kg` : ''}`) + (RANGO[p.objetivo] ? fila('pgmeta', 'Ritmo', textoRitmo(p)) : '') + fila('pgprog', 'Programa', `${PROG[prog]}. ${prog ? prog === 'manual' ? 'Calorías y macros puestos a mano' : 'Las calorías se ajustan solas; los macros, a mano' : `Todo se ajusta solo. ${comeAsi(p)}`}`)}${fila('pgreparto', 'Reparto de la semana', p.rep ? p.rep.every(x => !x) ? 'Igual todos los días' : 'A medida' : o.entrenos && o.entrenos < 7 ? 'Más los días de entreno' : 'Igual todos los días')}${fila('objetivo', p.simple ? 'Proteína y grasa' : 'Proteína, grasa y entrenos', comeAsi(p), `data-q="${q.id}"`)}</ul>
    <p class="suave">Al guardar, cambian las raciones del menú que aún no está comprado.</p>`;
  }
  function pPrograma() {
    const { q, p } = c(), o = objetivos(p); let prog = p.prog || '', prot = p.prot || 'alta', dieta = p.dieta || 'equilibrada', suelo = p.suelo || '';
    const m = p.mio || { prot: Math.round(o.prot), grasa: Math.round(o.grasa * 900 / o.kcal), kcal: Math.round(o.kcal / 10) * 10 };
    abre('Programa', `<form id="fprog" novalidate style="display:grid;gap:22px"><fieldset class="op alto"><legend>¿Quién decide?</legend>${[['', 'Guiado', 'La app pone las calorías y los macros y los ajusta cada semana'], ['medias', 'A medias', 'La app ajusta las calorías y tú pones la proteína y la grasa'], ['manual', 'Manual', 'Lo pones todo tú. La revisión solo te informa']].map(([v, n, t]) => `<label><input type="radio" name="prog" value="${v}" ${v === prog ? 'checked' : ''}>${n}<small>${t}</small></label>`).join('')}</fieldset>
    <div class="dg" style="display:grid;gap:22px">${pideMacros({ ...p, prog: '' }, deMi())}</div>
    <fieldset class="op alto dg dm"><legend>Mínimo de calorías</legend><label><input type="radio" name="suelo" value="" ${suelo ? '' : 'checked'}>Normal<small>El recomendable</small></label><label><input type="radio" name="suelo" value="bajo" ${suelo ? 'checked' : ''}>Bajo<small>Para quien gasta poco y con el normal casi no baja</small></label></fieldset>
    <div class="campos dosc da">${campo('okcal', 'Calorías', 'kcal', coma(m.kcal || Math.round(o.kcal)))}${campo('oprot', 'Proteína', 'g', coma(Math.round(m.prot)))}${campo('ograsa', 'Grasa', '%', coma(Math.round(m.grasa)))}</div><p class="suave da">Los hidratos son lo que queda.</p>${ERR}<div class="previa" id="oprev" aria-live="polite"></div></form>`, '<button type="submit" form="fprog" class="b">Guardar</button>');
    const f = $('#fprog', panel), val = k => leeNum($('#' + k, panel).value), nuevo = () => { const x = { ...p }; for (const k of ['prog', 'mio', 'suelo']) delete x[k]; if (prog) { x.prog = prog; x.mio = { prot: Math.round(val('oprot')), grasa: Math.round(val('ograsa')), ...(prog === 'manual' ? { kcal: Math.round(val('okcal')) } : {}) }; } else { x.prot = prot; x.dieta = dieta; } if (prog !== 'manual' && suelo) x.suelo = suelo; return x; };
    const mal = () => !prog ? null : prog === 'manual' && !(val('okcal') >= 800 && val('okcal') <= 7000) ? ['okcal', 'Escribe las calorías, entre 800 y 7000.'] : !(val('oprot') >= 20 && val('oprot') <= 500) ? ['oprot', 'Escribe la proteína en gramos, entre 20 y 500.'] : !(val('ograsa') >= GRASA[0] && val('ograsa') <= GRASA[1]) ? ['ograsa', `La grasa, entre un ${GRASA[0]} y un ${GRASA[1]} %.`] : null;
    const ver = () => { ponGramos(panel, { ...nuevo(), peso: p.peso }); panel.querySelectorAll('.dg').forEach(x => { x.hidden = !!prog && !(prog === 'medias' && x.classList.contains('dm')); }); panel.querySelectorAll('.da').forEach(x => { x.hidden = !prog; }); $('#okcal', panel).closest('.campo').hidden = prog !== 'manual'; if (mal()) return $('#oprev', panel).textContent = 'Revisa los números para ver cómo queda.'; const n = objetivos(nuevo()); $('#oprev', panel).innerHTML = `${num(miles(n.kcal), 'kcal al día')}<p>${miles(n.prot)} g de proteína, ${miles(n.hid)} de hidratos y ${miles(n.grasa)} de grasa.</p>${n.avisos.map(a => `<p><b>${esc(a)}</b></p>`).join('')}`; };
    f.oninput = ev => { const t = ev.target; if (t.name === 'prog') prog = t.value; if (t.name === 'prot') prot = t.value; if (t.name === 'dieta') dieta = t.value; if (t.name === 'suelo') suelo = t.value; $('#ferr', panel).textContent = ''; ver(); };
    envia('fprog', () => { const x = mal(); if (x) return falla(x[1], x[0]); const n = nuevo(); cierra(); cambia(() => { q.perfil = n; return recalcula(); }, conMenu('Programa guardado')); });
    ver();
  }
  // Reparto: lo que sube un día baja de los demás, y los que tienen candado no se tocan
  function pReparto() {
    const { q, p, o } = c(); let v = M.DIAS.map((_, i) => Math.round(reparto(p, i, o.entrenos) * 1000)); const fijo = new Set(), P5 = 50 / o.kcal * 1000;
    const hay = o.entrenos && o.entrenos < 7, PRE = { igual: () => M.DIAS.map(() => 0), finde: () => repartoDe([0, 0, 0, 0, 80, 150, 80]), ...(hay ? { entreno: () => null } : {}) };
    abre('Reparto de la semana', `<p class="suave">La semana suma siempre lo mismo. Si subes un día, los demás bajan; los que tengan candado se quedan como están.</p><div class="botones"><button type="button" class="b sec" data-pre="igual">Igual todos</button>${hay ? '<button type="button" class="b sec" data-pre="entreno">Más al entrenar</button>' : ''}<button type="button" class="b sec" data-pre="finde">Más el fin de semana</button></div><ul class="filas rep"></ul><p class="suave" id="rtot"></p>`, '<button type="button" class="b" data-x="si">Guardar</button>');
    let base = !p.rep; const ul = $('.rep', panel), ver = foco => { ul.innerHTML = M.DIAS.map((d, i) => `<li class="item"><button type="button" class="redondo cand" data-c="${i}" aria-pressed="${fijo.has(i)}" aria-label="${fijo.has(i) ? 'Quitar el candado' : 'Poner candado'}: ${d}">${ico(fijo.has(i) ? 'candado' : 'abierto')}</button><span><b>${d}</b><small>${miles(o.kcal * (1 + v[i] / 1000))} kcal</small></span><button type="button" class="redondo" data-i="${i}" data-d="-1" aria-label="Menos, ${d}">${ico('menos')}</button><button type="button" class="redondo" data-i="${i}" data-d="1" aria-label="Más, ${d}">${ico('mas')}</button></li>`).join(''); $('#rtot', panel).textContent = `Total de la semana: ${miles(o.kcal * 7)} kcal.`; if (foco) ul.querySelector(foco)?.focus(); };
    ul.onclick = ev => {
      const cc = ev.target.closest('[data-c]'), b = ev.target.closest('[data-i]'); if (cc) { const i = +cc.dataset.c; if (fijo.has(i)) fijo.delete(i); else fijo.add(i); return ver(`[data-c="${i}"]`); } if (!b) return;
      const i = +b.dataset.i, d = +b.dataset.d * P5, otros = v.map((_, j) => j).filter(j => j !== i && !fijo.has(j)); if (!otros.length) return aviso('Quita algún candado para poder mover las calorías.');
      const n = v.map((x, j) => j === i ? x + d : otros.includes(j) ? x - d / otros.length : x); if (n.some(x => Math.abs(x) > 250)) return aviso('Un día no puede alejarse más de un 25 % de la media.'); v = n; base = false; ver(`[data-i="${i}"][data-d="${b.dataset.d}"]`);
    };
    panel.querySelectorAll('[data-pre]').forEach(b => { b.onclick = () => { const r = PRE[b.dataset.pre](); base = !r; v = r || M.DIAS.map((_, i) => Math.round(reparto({ ...p, rep: null }, i, o.entrenos) * 1000)); fijo.clear(); ver(); }; });
    $('[data-x=si]', panel).onclick = () => { cierra(); cambia(() => { const x = { ...p }; if (base) delete x.rep; else x.rep = repartoDe(v); q.perfil = x; return recalcula(); }, conMenu('Reparto guardado')); };
    ver();
  }

  // ——— Revisión de la semana, paso a paso
  function pRevision() {
    if (!visible()) id = yo().id; ctx = null; const q = quien(), p = q.perfil, dud = P.dudosos(e(), q, hoy()), pasos = [...(p.pesos.some(x => x.f === hoy()) ? [] : [pasoPeso]), ...(dud.length ? [pasoDias] : []), pasoFin]; let i = 0;
    const sigue = () => { ctx = null; i++; pasos[i](); }, cuenta = () => pasos.length > 1 ? `<p class="suave">Paso ${i + 1} de ${pasos.length}</p>` : '';
    function pasoPeso() {
      abre('Revisión de la semana', `${cuenta()}<form id="frev" novalidate style="display:grid;gap:12px">${campo('ckg', `${deMi() ? 'Tu' : 'Su'} peso de hoy`, 'kg', '', `placeholder="${kg(p.peso)}" enterkeyhint="next"`)}${ERR}</form>`, '<button type="button" class="b sec" data-x="salta">Hoy no</button><button type="submit" form="frev" class="b">Seguir</button>');
      $('[data-x=salta]', panel).onclick = sigue; envia('frev', () => { if (ponPeso(q, hoy(), $('#ckg', panel).value, true)) sigue(); }); $('#ckg', panel).focus({ preventScroll: true });
    }
    function pasoDias() {
      abre('Revisión de la semana', `${cuenta()}<p>Estos días parecen incompletos. Dinos qué pasó, para que no estropeen las cuentas.</p><form id="frev" style="display:grid;gap:20px">${dud.map(d => { const ms = junta(d.faltan.map(m => minus(M.NOMBRE_MOMENTO[m]))); return `<fieldset class="op"><legend>${M.fecha(d.f).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }).replace(/^./, x => x.toUpperCase())}<small>${miles(d.kcal)} de ${miles(d.meta)} kcal${ms ? `. Sin apuntar: ${ms}` : ''}</small></legend><label><input type="radio" name="${d.f}" value="falta" checked>Falta algo</label><label><input type="radio" name="${d.f}" value="bien">${d.faltan.length ? `No ${deMi() ? 'comí' : 'comió'} nada más` : 'Está bien'}</label></fieldset>`; }).join('')}</form><p class="suave">Los días en los que falta algo no cuentan. Si te acuerdas de lo que comiste, puedes apuntarlo en el contador.</p>`, '<button type="submit" form="frev" class="b">Seguir</button>');
      envia('frev', f => { const d = new FormData(f); cambia(() => { for (const x of dud) if (d.get(x.f) === 'falta') { if (!x.faltan.length) K.falta(q, x.f, true); } else for (const m of x.faltan) K.ponParte(q, x.f, m, { c: true, q: 1 }); }, ''); sigue(); });
    }
    function pasoFin() {
      alDia(); ctx = null; const r = K.revision(e(), q, hoy(), c().pasos().kcal), k = c().camino(), manual = p.prog === 'manual';
      const meta = k.m && !k.mant ? k.listo ? `<p class="nota-b"><b>${deMi() ? 'Has llegado' : 'Ha llegado'} a ${dec1(k.m.kg)} kg.</b></p>` : `<p>${deMi() ? 'Llevas' : 'Lleva'} un ${Math.round(k.hecho * 100)} % del camino hasta ${dec1(k.m.kg)} kg.</p>` : '';
      if (!r.listo) { abre('Revisión de la semana', `${cuenta()}<p>Los objetivos siguen igual: todavía no hay datos bastantes para medir el gasto. ${r.faltan.pesos + r.faltan.comida === 1 ? 'Falta' : 'Faltan'} ${faltan(r)}, de los últimos 28 días.</p>${meta}`, '<button type="button" class="b" data-x="ya">Hecho</button>'); $('[data-x=ya]', panel).onclick = () => { cierra(); cambia(() => { q.perfil.revisa = hoy(); }, 'La siguiente, dentro de una semana'); }; return; }
      const a = objetivos(p), n = { ...p, peso: r.peso, gasto: { k: r.k, f: hoy() } }, b = objetivos(n), dif = r.k - a.gasto, quiere = b.ritmo, va = r.kgSemana, dl = k.m && !k.mant && !k.listo ? llegada(n, k.ahora) : null;
      const lin = (t, x, y, u) => [t, Math.round(x) === Math.round(y) ? `${miles(y)} ${u}` : `${miles(x)} → ${miles(y)} ${u}`], ks = v => Math.abs(v) < .05 ? 'está estable' : `${v < 0 ? 'baja' : 'sube'} ${kg(Math.abs(v), 2)} kg a la semana`;
      abre('Revisión de la semana', `${cuenta()}<p>En estos ${r.largo} días ${deMi() ? 'has comido' : 'ha comido'} una media de ${miles(r.come)} kcal y el peso ${ks(va)}. ${Math.abs(dif) < 15 ? 'El gasto sigue igual.' : `Eso quiere decir que ${deMi() ? 'gastas' : 'gasta'} ${dif > 0 ? 'más' : 'menos'} de lo que se había calculado.`}</p>
      ${tabla([lin('Gasto diario', a.gasto, b.gasto, 'kcal'), lin('Calorías, como tope', a.kcal, b.kcal, 'kcal'), lin('Proteína', a.prot, b.prot, 'g'), lin('Hidratos', a.hid, b.hid, 'g'), lin('Grasa', a.grasa, b.grasa, 'g')])}${meta}${dl ? `<p>Con esto, la llegada sería el <b>${conAnio(M.sumaDias(hoy(), dl))}</b>.</p>` : ''}
      <p class="suave">${manual ? 'Con el programa manual las calorías no cambian solas.' : `Con esto ${Math.abs(quiere) < .02 ? 'se mantendría el peso' : `el peso ${quiere < 0 ? 'bajaría' : 'subiría'} unos ${miles(Math.round(Math.abs(quiere) * 100) * 10)} g a la semana`}. El cambio es gradual: sube 100 kcal como mucho y baja hasta 150${Math.abs(c().pasos().kcal) >= 20 ? ', algo más si los pasos van en la misma dirección' : ''}.`} ${Object.values(e().semanas).some(s => s.compra.veces && s.lunes === M.lunesDe(hoy())) ? 'La semana que ya está comprada no cambia.' : ''}</p>`, '<button type="button" class="b sec" data-x="luego">Dejarlo igual</button><button type="button" class="b" data-x="si">Aplicar</button>');
      $('[data-x=luego]', panel).onclick = () => { cierra(); cambia(() => { q.perfil.revisa = hoy(); }, 'La siguiente, dentro de una semana'); };
      $('[data-x=si]', panel).onclick = () => { cierra(); cambia(() => { const p = q.perfil; p.gasto = { k: r.k, f: hoy() }; p.revisa = hoy(); p.peso = r.peso; return recalcula(); }, conMenu('Objetivos al día')); };
    }
    pasos[0]();
  }

  // ——— Descargar y explicar
  const HOJAS = [['todo', 'Historial completo', 'Peso, tendencia, gasto, calorías, macros, tope y pasos de cada día'], ['comidas', 'Comidas', 'Cada plato y cada cosa apuntada. Las últimas ocho semanas'], ['micros', 'Vitaminas y minerales', 'De cada día completo. Las últimas ocho semanas'], ['medidas', 'Medidas', 'Todas las que haya']];
  const vExportar = () => `${cab('Descargar los datos')}<p class="suave">Se abren con Excel, Numbers o Google Sheets.</p>${rangos()}<ul class="filas">${HOJAS.map(([k, n, t]) => `<li><button type="button" class="fila" data-a="pghoja" data-k="${k}"><span><b>${n}</b><small>${t}</small></span>${ico('bajar')}</button></li>`).join('')}</ul>`;
  const duda = (t, xs) => `<details class="plega"><summary>${t}</summary><div>${xs.map(x => `<p>${x}</p>`).join('')}</div></details>`;
  const vComo = () => `${cab('Cómo funciona')}<section>
    ${duda('El gasto', ['Se compara lo que comes con lo que hace el peso. Si comes 2.200 kcal y no cambias de peso, gastas 2.200. Es mejor que una fórmula, y que un reloj.', 'Usa los últimos 28 días y necesita 14 días entre pesadas, 5 pesadas y 10 días de comida completos. Mientras tanto se usa una fórmula, a la baja.'])}
    ${duda('La tendencia del peso', ['El peso sube y baja uno o dos kilos por agua, sal y digestión. La tendencia quita ese ruido, y es lo que se usa para todo.'])}
    ${duda('La revisión de la semana', ['Una vez a la semana, el gasto medido pasa a los objetivos y las raciones del menú se ajustan. El cambio es pequeño para que un dato raro no lo descoloque todo.', 'Si te sales del plan, no se castiga: se recalcula con lo que ha pasado y la fecha se mueve.'])}
    ${duda('El objetivo', ['Para perder grasa sin perder músculo se aconseja entre un 0,5 y un 1 % del peso a la semana. Más despacio también vale, y por encima de un 0,75 % la app avisa de que es rápido. Para ganar, entre un 0,1 y un 0,3 %.', 'Hay un mínimo de calorías que no se cruza nunca, aunque el ritmo elegido pida menos.'])}
    ${duda('Las vitaminas y los minerales', ['Salen de los ingredientes del menú y de los alimentos que apuntas, con la tabla del Departamento de Agricultura de Estados Unidos. Los objetivos son los de la EFSA, la autoridad europea, para cada edad y sexo.', 'Son aproximados: cambian con la variedad, la marca y la forma de cocinar.'])}
    ${duda('Qué se comparte', ['El peso, el objetivo y lo comido se guardan con el resto de tu perfil, así que tu familia puede verlos.', NOTA_FOTOS])}</section><p class="suave">Esto no sustituye a un nutricionista ni a un médico.</p>`;

  const VISTA = { '': vPanel, peso: vPeso, gasto: vGasto, objetivo: vObjetivo, balance: vBalance, nutricion: vNutricion, micros: vMicros, micro: vMicro, habitos: vHabitos, medidas: vMedidas, fotos: vFotos, pasos: vPasos, estrategia: vEstrategia, plan: vEstrategia, exportar: vExportar, como: vComo };
  const visible = () => !!app.querySelector('[data-pg-raiz]');
  function vista() { ctx = null; if (!persona(id) || ligada(id)) id = yo().id; if (pag && Date.now() - visto > 6e4) { alDia(); visto = Date.now(); } return `<span data-pg-raiz hidden></span>${VISTA[pag]()}`; }
  // Al cambiar de página se vuelve arriba y el foco va al título
  const va = (p, m = '') => { pag = p; med = m; if (visible()) { pinta(); scrollTo(0, 0); const h = $('h1', app); h.tabIndex = -1; h.focus({ preventScroll: true }); } else ir('progreso'); };
  app.addEventListener('pointerdown', ev => toca(ev, app)); app.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' || ev.buttons) toca(ev, app); });
  app.addEventListener('change', ev => { const k = ev.target.dataset?.pg, v = ev.target.value; if (!k) return; if (k === 'cma') par = [v, par[1] || fechasM().at(-1)]; if (k === 'cmb') par = [par[0] || fechasM()[0], v]; if (k === 'cfa') parF[0] = v; if (k === 'cfb') parF[1] = v; pinta(); });
  const acciones = {
    progreso: d => { id = d.q || yo().id; va(d.p || ''); }, pgir: d => va(d.p), pgquien: d => { id = d.q; pinta(); }, pgrango: d => { rango = +d.v; pinta(); }, pgdato: d => { dato = +d.v; pinta(); }, pgcontra: d => { contra = d.v; pinta(); }, pgnmic: d => { nmic = +d.v; pinta(); },
    pgqueda: d => { const z = c().z; if (+d.v) z.ver.queda = 1; else delete z.ver.queda; V.guarda(); pinta(); }, pgmicro: d => { mk = d.k; va('micro'); }, pgmeta2: pCifras,
    pgfija: () => { const xs = c().z.ver.fijos || FIJOS0; if (xs.includes(mk)) return apunta(z => { z.ver.fijos = xs.filter(k => k !== mk); }, 'Quitado del panel'); if (xs.length >= 8) return aviso('Caben ocho. Quita antes alguno.'); apunta(z => { z.ver.fijos = [...xs, mk]; }, 'Fijado en el panel'); },
    pgmes: d => { const m = mes || hoy().slice(0, 7), n = d.d > 0 ? M.sumaDias(`${m}-01`, 32) : M.sumaDias(`${m}-01`, -1); mes = n.slice(0, 7); pinta(); }, pgdia: d => pDia(d.f), pgciclo: () => apunta(z => { if (z.ver.ciclo) delete z.ver.ciclo; else z.ver.ciclo = 1; }, c().z.ver.ciclo ? 'El ciclo ya no se ve. Los días marcados se guardan' : 'Ya puedes marcar los días en el calendario'),
    pgmedida: d => va('medidas', d.k), pgmedidas: () => pMedidas(), pgcuales: pCuales, pggrasa: d => { const q = quien(); cambia(() => { q.perfil.grasa = +d.v; return recalcula(); }, conMenu('Grasa corporal guardada')); },
    pgfoto: () => pFoto(), pgverfoto: d => pVerFoto(d.f, d.v), pgvistaf: d => { vistaF = d.v; pinta(); }, pgtarjeta: d => pTarjeta(d.f, d.g).catch(() => aviso('No se han podido abrir las fotos.')), pgpasos: () => pPasos(),
    pgmeta: pMeta, pgmantener: mantener, pgprog: pPrograma, pgreparto: pReparto, pgpersonaliza: pPersonaliza, pgpesos: pPesos, cpeso: () => pPeso(), crevision: pRevision,
    pghoja: d => { alDia(); const q = quien(), t = P.hojaDe(d.k, e(), q, V.de(q.id), hoy(), rango); if (t.trim().split('\r\n').length < 2) return aviso('Todavía no hay datos para esa hoja.'); entrega(new Blob([t], { type: 'text/csv' }), `mydiet-${d.k}-${hoy()}.csv`); }
  };
  return { vista, tras: () => { tras(); }, acciones, alDia, titulo: () => pag ? $('h1', app)?.textContent : '', inicio: () => { pag = ''; med = ''; } };
}
