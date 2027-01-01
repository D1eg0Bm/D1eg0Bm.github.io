// Pantallas del contador: el día y apuntar lo que se come. Las cuentas están en contador.js; el peso y los objetivos, en pprogreso.js
import * as M from './motor.js';
import * as K from './contador.js';
import { tocaRevisar, objetivos, ritmoDe, RITMO, RANGO } from './nutricion.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { POR_ID } from './datos/recetas.js';
import { esc, minus, ico, aviso } from './comun.js';
const $ = (s, d) => d.querySelector(s);
export const miles = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
export const kg = (x, d = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d });
export const deci = x => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });
export const leeNum = v => { const x = Number(String(v ?? '').trim().replace(',', '.')); return String(v ?? '').trim() === '' ? NaN : x; };
const TRAS = { D: 'al desayuno', C: 'a la comida', M: 'a la merienda', N: 'a la cena' };
export const DIETAS = { equilibrada: ['Grasas normales', 'Hidratos y grasas repartidos. Va bien a casi todo el mundo'], hidratos: ['Grasas bajas', 'Más hidratos: arroz, pasta, pan y fruta. Para quien entrena mucho'], grasas: ['Grasas altas', 'Menos hidratos. Para quien se queda más lleno con huevos, aguacate o frutos secos'] };
export const PROT = { baja: ['Baja', 'Lo justo para mantener el músculo'], media: ['Normal', 'Suficiente para casi todo el mundo'], alta: ['Alta', 'La recomendada si entrenas o quieres perder grasa'], muyalta: ['Muy alta', 'Quita más el hambre, pero no da más músculo'] };
export const comeAsi = p => p.prog ? 'Macros puestos a mano' : `Proteína ${minus(PROT[p.prot || 'alta'][0])} y ${minus(DIETAS[p.dieta || 'equilibrada'][0])}`;
// Lo que pregunta MacroFactor: cuánta proteína y cuánta grasa, con los gramos de cada opción para esa persona. Si están puestos a mano, no hay ninguna marcada
const sinMano = ({ prog, mio, ...p }) => p, opcion = (n, v, t, d, si, p) => `<label><input type="radio" name="${n}" value="${v}" ${si ? 'checked' : ''}>${t}<small>${d}</small><small class="g" data-g="${n}-${v}">${gramosDe(n, v, p)}</small></label>`;
export const gramosDe = (n, v, p) => { const o = objetivos({ ...sinMano(p), [n]: v }); return n === 'prot' ? `${miles(o.prot)} g al día${p.simple ? '' : `, ${kg(o.prot / p.peso)} g por kilo`}` : `${miles(o.grasa)} g de grasa y ${miles(o.hid)} g de hidratos`; };
export const pideMacros = (p, propio) => `<fieldset class="op alto"><legend>¿Cuánta proteína ${propio ? 'quieres' : 'quiere'}?</legend>${Object.entries(PROT).map(([v, [t, d]]) => opcion('prot', v, t, d, !p.prog && (p.prot || 'alta') === v, p)).join('')}</fieldset>
<fieldset class="op alto"><legend>¿Y cuánta grasa?</legend>${Object.entries(DIETAS).map(([v, [t, d]]) => opcion('dieta', v, t, d, !p.prog && (p.dieta || 'equilibrada') === v, p)).join('')}</fieldset><p class="suave nota-dieta">${p.prog ? 'Ahora la proteína y la grasa están puestas a mano. Si eliges aquí, vuelven a salir solas.' : 'Las calorías son las mismas: lo que no es proteína ni grasa va a hidratos.'}</p>`;
export const ponGramos = (d, p) => d.querySelectorAll('[data-g]').forEach(x => { const [n, v] = x.dataset.g.split('-'); x.textContent = gramosDe(n, v, p); });
export const barra = (n, hay, meta, plan = 0, futuro = false) => `<div class="mac"><b>${n}</b><span><strong>${miles(futuro ? plan : hay)}</strong> de ${miles(meta)} g</span><div class="progreso doble" aria-hidden="true">${plan ? `<i class="plan" style="transform:scaleX(${Math.min(1, (hay + plan) / meta).toFixed(3)})"></i>` : ''}<i style="transform:scaleX(${Math.min(1, hay / meta).toFixed(3)})"></i></div></div>`;
const tres = (c, fu) => `<div class="tres">${barra('Proteína', c.comido[1], c.meta.prot, c.queda[1], fu)}${barra('Hidratos', c.comido[2], c.meta.hid, c.queda[2], fu)}${barra('Grasa', c.comido[3], c.meta.grasa, c.queda[3], fu)}</div>`; // fu: un día que aún no ha llegado enseña lo previsto
const lineaKcal = c => `<div class="progreso doble alta2" aria-hidden="true">${c.queda[0] ? `<i class="plan" style="transform:scaleX(${Math.min(1, (c.comido[0] + c.queda[0]) / c.meta.kcal).toFixed(3)})"></i>` : ''}<i style="transform:scaleX(${Math.min(1, c.comido[0] / c.meta.kcal).toFixed(3)})"></i></div>`;
const ahoraToca = () => { const h = new Date().getHours(); return h < 11 ? 'D' : h < 17 ? 'C' : h < 20 ? 'M' : 'N'; };

export function creaContador({ app, panel, abre, cierra, datos, yo, persona, nombre, ligada, cambia, ir, dibuja, fi, pinta, verPlato, recalcula }) {
  let f = '', id = '';
  const hoy = () => M.iso(new Date()), e = () => datos();
  const quien = () => persona(id) || yo(), deMi = () => quien().id === yo().id;
  const cuenta = (q = quien(), d = f) => K.cuenta(e(), q, d, hoy());
  const dicho = d => { const n = M.entre(d, hoy()); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : n === -1 ? 'Mañana' : M.fecha(d).toLocaleDateString('es-ES', { weekday: 'long' }).replace(/^./, c => c.toUpperCase()); };
  const corta = d => M.fecha(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  const tope = () => { const u = Object.keys(e().semanas).sort().at(-1); return u && M.sumaDias(u, 6) > hoy() ? M.sumaDias(u, 6) : hoy(); };
  const abreEn = (d = hoy(), q = yo().id) => { f = d; id = q; ir('contador'); };

  // La dieta se le pregunta a cada uno; por quien no usa la app en su móvil, se pregunta aquí
  const preguntas = () => {
    const p = yo().perfil; if (!p.prog && !(p.dieta && p.prot)) return `<div class="nota-b"><p><b>Elige tus macros.</b> Dinos cuánta proteína y cuánta grasa quieres${p.simple ? '' : ', y a qué ritmo quieres ir'}.</p><button type="button" class="b" data-a="objetivo">Elegir</button></div>`;
    const xs = e().personas.filter(x => x.id !== yo().id && !x.perfil.prog && !(x.perfil.dieta && x.perfil.prot) && !ligada(x.id));
    return xs.length ? `<div class="nota-b"><p><b>${xs.length > 1 ? 'Hay dietas por elegir.' : `Elige la dieta de ${esc(nombre(xs[0]))}.`}</b> Cada uno puede llevar la suya, aunque comáis lo mismo.</p><div class="botones">${xs.map(x => `<button type="button" class="b" data-a="objetivo" data-q="${x.id}">${xs.length > 1 ? esc(nombre(x)) : 'Elegir'}</button>`).join('')}</div></div>` : '';
  };
  // ——— Tarjeta de Hoy
  function tarjeta() {
    const q = yo(), c = cuenta(q, hoy()), r = c.meta.kcal - c.comido[0], p = q.perfil;
    return `<section class="conta"><button type="button" class="ver2" data-a="contador" aria-label="Abrir el contador. ${r >= 0 ? 'Te quedan' : 'Te pasas'} ${miles(Math.abs(r))} kilocalorías"><span class="kcal"><small>${r >= 0 ? 'Te quedan' : 'Te pasas'}</small><b>${miles(Math.abs(r))}</b> kcal</span><span class="suave">${miles(c.comido[0])} de ${miles(c.meta.kcal)}</span>${ico('sigue')}</button>${lineaKcal(c)}${tres(c)}
    <div class="botones"><button type="button" class="b sec" data-a="capuntar">Apuntar comida</button>${p.simple ? '' : `<button type="button" class="b sec" data-a="cpeso">Apuntar peso</button>`}</div></section>
    ${preguntas()}`;
  }
  // Va con lo demás que está pendiente, al final de Hoy
  function revision() {
    const q = yo(), p = q.perfil, rev = !p.simple && tocaRevisar(p, hoy()) && K.revision(e(), q, hoy());
    return rev?.listo ? `<button type="button" class="fila suelta" data-a="crevision"><span class="redondo">${ico('semana')}</span><span><b>Tu revisión de la semana está lista</b><small>Tus objetivos se ajustan a tu gasto real</small></span>${ico('sigue')}</button>` : '';
  }

  // Qué se ha hecho para compensar un capricho, dicho corto
  const goloso = c => {
    if (c.comidas.some(x => x.cap && x.parte)) return `<p class="suave">Hoy hay capricho, así que lo demás del día es más ligero, con menos hidratos y grasa.${c.sube >= 10 ? ` Las ${miles(c.sube)} kcal que no caben se quitan poco a poco de otros días.` : ''}${c.sobra >= 10 ? ` Aun así ${deMi() ? 'te pasas' : 'se pasa'} ${miles(c.sobra)} kcal.` : ''}</p>`.replace('Hoy hay', c.f === hoy() ? 'Hoy hay' : 'Ese día hay');
    return c.cede >= 10 ? `<p class="suave">El tope de este día baja ${miles(c.cede)} kcal para compensar el capricho de la semana.</p>` : '';
  };
  // ——— La pantalla
  const filaMenu = (c, x) => {
    const hoyMismo = c.f === hoy(), k = x.n[0] * x.parte, est = x.parte === 0 ? 'No comido' : `${miles(k)} kcal${x.parte !== 1 ? `, ${Math.round(x.parte * 100)} % de la ración` : ''}${x.cap ? ', capricho' : ''}`;
    return `<li class="item ${x.hecho ? 'ya' : ''}">${hoyMismo ? `<label class="tic"><input type="checkbox" data-c="comido" data-m="${x.m}" ${x.hecho ? 'checked' : ''} ${x.h.hecho ? 'disabled' : ''}><span>${ico('ok')}</span><span class="oculto">${esc(M.nombrePlato(x.h))}, comido</span></label>` : ''}<button type="button" class="fila" data-a="cparte" data-m="${x.m}">${dibuja(x.h)}<span><b>${esc(M.nombrePlato(x.h))}</b><small>${est}</small></span></button></li>`;
  };
  const cuantoX = x => x.k ? M.cantidad(x.k, x.q * 100) : x.q === 1 ? x.u || '' : `${deci(x.q)} × ${x.u || 'ración'}`;
  const filaX = x => `<li><button type="button" class="fila" data-a="capunte" data-u="${x.id}">${x.k ? fi(x.k) : `<span class="redondo">${ico(x.r ? 'hoy' : 'fuera')}</span>`}<span><b>${esc(x.t)}</b><small>${miles(x.n[0] * x.q)} kcal${cuantoX(x) ? `, ${esc(cuantoX(x))}` : ''}</small></span></button></li>`;
  function momento(c, x) {
    const xs = x.xs, kc = (x.n ? x.n[0] * x.parte : 0) + x.xs.reduce((t, y) => t + y.n[0] * y.q, 0), vacio = !x.n && !xs.length;
    return `<section class="momento"><div class="cab"><h2>${M.NOMBRE_MOMENTO[x.m]}<small>${kc ? `${miles(kc)} kcal` : ''}</small></h2><button type="button" class="redondo" data-a="capuntar" data-m="${x.m}" aria-label="Añadir ${TRAS[x.m]}">${ico('mas')}</button></div>
    ${vacio ? `<div class="hueco2"><p class="suave">${x.nada ? 'Nada.' : c.pausa ? 'En pausa.' : x.fuera ? c.f < hoy() ? `Ese día ${deMi() ? 'comiste' : 'comió'} fuera y no está apuntado.` : `${deMi() ? 'Comes' : 'Come'} fuera. Apunta aquí lo que ${deMi() ? 'comas' : 'coma'}.` : 'No hay nada apuntado.'}</p>${x.nada ? `<button type="button" class="b tx" data-a="cnada" data-m="${x.m}">Quitar</button>` : c.f <= hoy() && x.m !== 'M' && !c.pausa ? `<button type="button" class="b tx" data-a="cnada" data-m="${x.m}">No ${deMi() ? 'comí' : 'comió'} nada</button>` : ''}</div>` : `<ul class="filas">${x.n ? filaMenu(c, x) : ''}${xs.map(filaX).join('')}</ul>`}</section>`;
  }
  function vista() {
    if (!f || f > tope()) f = hoy(); if (!persona(id)) id = yo().id;
    const q = quien(), c = cuenta(), pasado = f < hoy(), futuro = f > hoy(), r = c.meta.kcal - c.comido[0], fin = c.comido[0] + c.queda[0];
    const gente = e().personas.filter(x => !ligada(x.id)), aj = !pasado && !futuro && K.reajuste(c), te = deMi() ? 'te' : 'le';
    const gran = pasado ? [`${deMi() ? 'Comiste' : 'Comió'}`, c.comido[0]] : futuro ? ['Previsto', c.queda[0]] : r >= 0 ? [`${te === 'te' ? 'Te' : 'Le'} quedan`, r] : [`${te === 'te' ? 'Te' : 'Se'} pasa${te === 'te' ? 's' : ''}`, -r];
    return `<header class="cab cvolver"><button type="button" class="redondo" data-pest="hoy" aria-label="Volver a Hoy">${ico('atras')}</button><h1>Contador</h1></header>
    ${gente.length > 1 ? `<div class="op" role="group" aria-label="Persona">${gente.map(x => `<button type="button" data-a="cquien" data-q="${x.id}" aria-pressed="${x === q}">${esc(nombre(x))}</button>`).join('')}</div>` : ''}
    <div class="navdia" data-contador><button type="button" class="redondo" data-a="cdia" data-d="-1" aria-label="Día anterior" ${M.entre(f, hoy()) >= K.GUARDA - 15 ? 'disabled' : ''}>${ico('atras')}</button><div aria-live="polite"><b>${dicho(f)}</b><small>${corta(f)}</small></div><button type="button" class="redondo gira" data-a="cdia" data-d="1" aria-label="Día siguiente" ${f >= tope() ? 'disabled' : ''}>${ico('atras')}</button></div>
    <section class="conta"><p class="kcal"><small>${gran[0]}</small><b>${miles(gran[1])}</b> kcal<span class="suave">${pasado || futuro ? `De ${miles(c.meta.kcal)}` : `${miles(c.comido[0])} de ${miles(c.meta.kcal)}`}</span></p>${lineaKcal(c)}${tres(c, futuro)}
    ${c.pausa ? '<p class="suave">Este día está en pausa. Solo cuenta lo que apuntes.</p>' : ''}${!pasado && !futuro && c.queda[0] ? `<p class="suave">Con lo que queda del menú ${deMi() ? 'acabas' : 'acaba'} en ${miles(fin)} kcal.</p>` : ''}${goloso(c)}</section>
    ${aj ? `<div class="nota-b"><p>${aj.pasa ? `<b>Con lo que queda ${deMi() ? 'te pasarías' : 'se pasaría'} ${miles(aj.pasa)} kcal.</b> ${deMi() ? 'Sírvete' : 'Sírvele'} el ${Math.round(aj.f * 100)} % de ${junta(aj.ms.map(m => minus(M.NOMBRE_MOMENTO[m])))}${aj.queda > c.meta.kcal * .01 ? ` y ${deMi() ? 'te pasarás' : 'se pasará'} solo ${miles(aj.queda)}` : ' y cuadra'}.` : `<b>Ya cabe la ración entera</b> de ${junta(aj.ms.map(m => minus(M.NOMBRE_MOMENTO[m])))}.`}</p><button type="button" class="b" data-a="cajusta">${aj.pasa ? 'Ajustar lo que queda' : 'Poner la ración entera'}</button></div>` : ''}
    ${c.comidas.map(x => momento(c, x)).join('')}
    ${futuro || c.pausa ? '' : `<button type="button" class="b tx" data-a="cfalta" aria-pressed="${c.no}">${c.no ? 'Marcado: falta algo por apuntar. Quitar la marca' : pasado ? 'Ese día falta algo por apuntar' : 'Hoy no voy a apuntarlo todo'}</button>`}
    ${semana(q)}<button type="button" class="fila suelta" data-a="progreso" data-q="${q.id}"><span class="redondo">${ico('progreso')}</span><span><b>${deMi() ? 'Tu progreso' : `Progreso de ${esc(nombre(q))}`}</b><small>Peso, gasto, objetivos, vitaminas y más</small></span>${ico('sigue')}</button>`;
  }
  const junta = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;

  // Los últimos siete días: cada barra es lo comido frente al tope de ese día
  function semana(q) {
    const ds = K.diasComidos(e(), q, hoy(), 7), con = ds.filter(d => d.ok && d.c.comido[0]), max = Math.max(1.15, ...ds.map(d => Math.min(1.6, d.c.comido[0] / d.c.meta.kcal)));
    if (!ds.some(d => d.c.comido[0])) return '';
    const dif = con.length ? con.reduce((t, d) => t + d.c.comido[0] - d.c.meta.kcal, 0) / con.length : 0, media = j => con.reduce((t, d) => t + d.c.comido[j], 0) / con.length;
    return `<section><h2>Últimos 7 días</h2><div class="grafica"><div class="dias7" style="--parte:${(1 / max).toFixed(3)}">${ds.map(d => { const v = d.c.comido[0] / d.c.meta.kcal; return `<button type="button" data-a="cver" data-f="${d.f}" class="${d.ok ? '' : 'medio'}" aria-label="${dicho(d.f)}, ${corta(d.f)}: ${miles(d.c.comido[0])} de ${miles(d.c.meta.kcal)} kilocalorías${d.ok ? '' : ', sin apuntar del todo'}"><span class="col"><i style="height:${(Math.min(v, max) / max * 100).toFixed(1)}%"></i></span><b>${'DLMXJVS'[M.fecha(d.f).getDay()]}</b><small>${d.c.comido[0] ? miles(d.c.comido[0]) : ''}</small></button>`; }).join('')}</div></div>
    <p class="suave">${con.length ? `De media, ${miles(media(0))} kcal al día: ${Math.abs(dif) < 15 ? 'justo en el tope' : `${miles(Math.abs(dif))} por ${dif < 0 ? 'debajo' : 'encima'} del tope`}. Proteína, ${miles(media(1))} g; hidratos, ${miles(media(2))} g; grasa, ${miles(media(3))} g.` : ''} La línea es el tope de cada día.${ds.some(d => !d.ok) ? ' Las barras claras son días sin apuntar del todo y no cuentan en la media.' : ''}</p></section>`;
  }

  // ——— Apuntar
  let mm = 'C';
  function pBuscar(m = mm) {
    mm = m; const q = quien();
    abre('Apuntar comida', `<div class="op cuatro" role="group" aria-label="Momento del día">${M.MOMENTOS.map(x => `<button type="button" data-mm="${x}" aria-pressed="${x === mm}">${M.NOMBRE_MOMENTO[x]}</button>`).join('')}</div><form id="fcbusca"><div class="campo"><label for="cq">¿Qué ${deMi() ? 'has' : 'ha'} comido?</label><input id="cq" type="search" maxlength="60" autocomplete="off" enterkeyhint="search" placeholder="Pizza, cerveza, plátano…"></div></form><div id="cres"></div>`, '<button type="button" class="b sec" data-x="mano">Poner las calorías a mano</button>');
    const inp = $('#cq', panel), res = $('#cres', panel); let xs = [];
    const fila = (x, i) => `<li><button type="button" class="fila" data-i="${i}">${x.k ? fi(x.k) : `<span class="redondo">${ico(x.r ? 'hoy' : x.suyo ? 'vuelta' : 'fuera')}</span>`}<span><b>${esc(x.t)}</b><small>${x.k ? `${miles(x.n[0])} kcal cada 100 ${x.ml ? 'ml' : 'g'}` : `${miles(x.n[0])} kcal${x.u ? `, ${esc(x.u)}` : ''}`}${x.r ? '. Plato de MyDiet' : ''}</small></span>${ico('mas')}</button></li>`;
    const pon = () => {
      const v = inp.value.trim(); xs = v ? K.busca(q, v) : K.habituales(q);
      res.innerHTML = xs.length ? `${v ? '' : `<h3>Lo que más ${deMi() ? 'apuntas' : 'come'}</h3>`}<ul class="filas">${xs.map(fila).join('')}</ul>` : v ? '<p class="suave">No está. Prueba con otra palabra, o pon tú las calorías: salen en la etiqueta.</p>' : `<p class="suave">Aquí hay platos de restaurante, bebidas, alimentos sueltos y los platos de MyDiet. Lo del menú no hace falta apuntarlo.</p>`;
    };
    inp.oninput = pon; $('#fcbusca', panel).onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); inp.blur(); };
    $('.cuatro', panel).onclick = ev => { const b = ev.target.closest('[data-mm]'); if (!b) return; mm = b.dataset.mm; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); };
    res.onclick = ev => { const b = ev.target.closest('[data-i]'); if (b) pCantidad(xs[+b.dataset.i]); };
    $('[data-x=mano]', panel).onclick = () => pMano({ t: K.busca(q, inp.value).length ? '' : inp.value.trim() });
    pon(); inp.focus({ preventScroll: true });
  }
  const resumen = n => `<p class="kcal centro"><b>${miles(n[0])}</b> kcal</p><p class="suave" style="text-align:center">${Math.round(n[1])} g de proteína, ${Math.round(n[2])} de hidratos y ${Math.round(n[3])} de grasa</p>`;
  // x: lo elegido. Si lleva u0, ya estaba apuntado y se edita
  function pCantidad(x) {
    const peso = !!x.k, a = peso && ALIMENTOS[x.k], paso = peso ? a.ud || 10 : .5; let c = peso ? x.g || a.ud || (a.n[0] > 400 ? 15 : 100) : x.q || 1;
    abre(x.t, `${peso ? `<div class="campo cg"><label for="cg">Cantidad en crudo o tal como se come${a.ml ? '' : ', sin hueso ni piel'}</label><span class="u"><input id="cg" inputmode="decimal" autocomplete="off" value="${String(c).replace('.', ',')}"><i>${a.ml ? 'ml' : 'g'}</i></span></div>` : ''}<div class="cuantos"><button type="button" class="redondo" data-x="menos" aria-label="Menos">${ico('menos')}</button><p aria-live="polite"><b id="ccuanto"></b></p><button type="button" class="redondo" data-x="mas" aria-label="Más">${ico('mas')}</button></div><div id="cn"></div>${x.u0 ? '' : `<p class="suave" style="text-align:center">Se añade ${TRAS[mm]}.</p>`}`, `${x.u0 ? '<button type="button" class="b sec" data-x="quita">Quitar</button>' : '<button type="button" class="b sec" data-x="vuelve">Volver</button>'}<button type="button" class="b" data-x="pon">${x.u0 ? 'Guardar' : 'Apuntar'}</button>`);
    const inp = $('#cg', panel), veces = () => peso ? c / 100 : c, ver = () => { $('#cn', panel).innerHTML = resumen(x.n.map(v => v * veces())); $('#ccuanto', panel).textContent = peso ? a.udNombre ? M.cantidad(x.k, c) : `${deci(c)} ${a.ml ? 'ml' : 'g'}` : c === 1 ? x.u || '1 ración' : `${deci(c)} × ${x.u || '1 ración'}`; $('[data-x=menos]', panel).disabled = c <= paso; };
    if (inp) inp.oninput = () => { const v = leeNum(inp.value); if (v > 0 && v <= 5000) { c = v; ver(); } };
    for (const [n, d] of [['menos', -1], ['mas', 1]]) $(`[data-x=${n}]`, panel).onclick = () => { c = Math.min(peso ? 5000 : 20, Math.max(paso, Math.round((c + d * paso) * 100) / 100)); if (inp) inp.value = deci(c).replace('.', ''); ver(); };
    $('[data-x=pon]', panel).onclick = () => {
      if (inp && !(leeNum(inp.value) >= 1 && leeNum(inp.value) <= 5000)) { aviso('Escribe la cantidad, entre 1 y 5000.'); return inp.focus(); }
      const q = quien(), d = f, m = mm; cierra();
      cambia(() => { if (x.u0) { const y = q.diario?.[d]?.x?.[x.u0]; if (y) y.q = veces(); } else K.apunta(q, d, { m, t: x.t, n: x.n.map(v => Math.round(v * 10) / 10), q: veces(), ...(x.u ? { u: x.u } : {}), ...(x.k ? { k: x.k } : {}), ...(x.r ? { r: x.r } : {}) }); }, x.u0 ? 'Cantidad guardada' : `${x.t}: apuntado`);
    };
    const v = $('[data-x=vuelve]', panel); if (v) v.onclick = () => pBuscar();
    const qu = $('[data-x=quita]', panel); if (qu) qu.onclick = () => { const q = quien(), d = f; cierra(); cambia(() => K.quita(q, d, x.u0), 'Quitado'); };
    ver();
  }
  function pMano(x = {}) {
    const campo = (k, n, u, req) => `<div class="campo"><label for="m${k}">${n}</label><span class="u"><input id="m${k}" name="${k}" inputmode="decimal" autocomplete="off" enterkeyhint="next" ${req ? 'required' : ''}><i>${u}</i></span></div>`;
    abre('Poner las calorías a mano', `<form id="fcmano" novalidate style="display:grid;gap:20px"><div class="campo"><label for="mt">Qué es</label><input id="mt" name="t" maxlength="60" autocomplete="off" enterkeyhint="next" value="${esc(x.t || '')}"></div>
    <fieldset class="op"><legend>Los valores son</legend><label><input type="radio" name="por" value="" checked>De toda la ración</label><label><input type="radio" name="por" value="100">Por 100 g, como en la etiqueta</label></fieldset>
    <div class="campo cgr"><label for="mg">Cuánto ${deMi() ? 'has' : 'ha'} comido</label><span class="u"><input id="mg" name="g" inputmode="decimal" autocomplete="off"><i>g</i></span></div>
    <div class="campos dosc">${campo('kcal', 'Calorías', 'kcal')}${campo('p', 'Proteína', 'g')}${campo('h', 'Hidratos', 'g')}${campo('gr', 'Grasa', 'g')}</div><p class="suave">Si dejas las calorías en blanco, salen de los macros. Lo que no sepas puede quedar vacío.</p><p class="error" id="ferr" role="alert"></p></form>`, '<button type="button" class="b sec" data-x="vuelve">Volver</button><button type="submit" form="fcmano" class="b">Apuntar</button>');
    $('[data-x=vuelve]', panel).onclick = () => pBuscar();
    $('#fcmano', panel).onsubmit = ev => {
      ev.preventDefault(); ev.stopPropagation(); const d = new FormData(ev.target), v = k => leeNum(d.get(k)), n = [v('kcal'), v('p'), v('h'), v('gr')], mal = (t, k) => { $('#ferr', panel).textContent = t; ev.target.elements[k].focus(); };
      if (n.every(Number.isNaN)) return mal('Escribe al menos las calorías.', 'kcal'); if (n.some(y => y < 0 || y > 9000)) return mal('Revisa los números: hay alguno que no puede ser.', 'kcal');
      const m = n.map(y => Number.isNaN(y) ? 0 : y); if (Number.isNaN(n[0])) m[0] = 4 * m[1] + 4 * m[2] + 9 * m[3];
      const por = !!d.get('por'), g = v('g'); if (por && !(g > 0 && g <= 5000)) return mal('Escribe cuántos gramos.', 'g'); if (por && m[0] > 900) return mal('Ningún alimento tiene más de 900 kcal por 100 g.', 'kcal'); if (!por && 4 * m[1] + 4 * m[2] + 9 * m[3] > m[0] * 1.3 + 30) return mal('Esos macros suman más calorías que las que has puesto. Revísalos.', 'kcal');
      const q = quien(), dd = f, mo = mm, t = String(d.get('t')).trim() || 'Comida', n2 = por ? m.map(y => y * g / 100) : m; cierra();
      cambia(() => K.apunta(q, dd, { m: mo, t, n: n2.map(y => Math.round(y * 10) / 10), u: por ? `${deci(g)} g` : '1 ración' }), `${t}: apuntado`);
    };
    $(x.t ? '#mkcal' : '#mt', panel).focus({ preventScroll: true });
  }
  // Cuánto se ha comido de un plato del menú
  function pParte(m) {
    const c = cuenta(), x = c.comidas.find(y => y.m === m); if (!x?.n) return cierra(); const de = [[0, 'Nada'], [.5, 'La mitad'], [.75, 'Tres cuartos'], [1, 'Mi ración'], [1.25, 'Un cuarto más'], [1.5, 'La mitad más'], [2, 'El doble']];
    if (!de.some(([v]) => v === x.parte)) de.push([x.parte, `El ${Math.round(x.parte * 100)} %`]), de.sort((a, b) => a[0] - b[0]);
    abre(M.nombrePlato(x.h), `<fieldset class="op"><legend>¿Cuánto ${x.hecho ? deMi() ? 'has comido' : 'ha comido' : deMi() ? 'vas a comer' : 'va a comer'}?</legend>${de.map(([v, t]) => `<label><input type="radio" name="cparte" value="${v}" ${v === x.parte ? 'checked' : ''}>${v === 1 && !deMi() ? 'Su ración' : t}</label>`).join('')}</fieldset><div id="cn">${resumen(x.n.map(v => v * x.parte))}</div>${x.cap ? '<p class="suave">Es un capricho: sale entero y lo demás se aligera para compensarlo.</p>' : ''}`, `<button type="button" class="b sec" data-a="cplato" data-m="${m}">Ver el plato</button><button type="button" class="b" data-x="pon">Guardar</button>`);
    panel.querySelectorAll('[name=cparte]').forEach(b => { b.onchange = () => { $('#cn', panel).innerHTML = resumen(x.n.map(v => v * b.value)); }; });
    $('[data-x=pon]', panel).onclick = () => { const v = +panel.querySelector('[name=cparte]:checked').value, q = quien(), d = f; cierra(); cambia(() => K.ponParte(q, d, m, { q: v }), 'Ración guardada'); };
  }

  const enContador = () => !!$('.navdia[data-contador]', app);

  const acciones = {
    contador: d => abreEn(hoy(), d.q || yo().id), cver: d => { f = d.f; pinta(); scrollTo(0, 0); }, cquien: d => { id = d.q; pinta(); },
    cdia: d => { const n = M.sumaDias(f, +d.d); if (n <= tope()) { f = n; pinta(); } },
    capuntar: d => { if (!enContador()) { f = hoy(); id = yo().id; } pBuscar(d.m || (f === hoy() ? ahoraToca() : 'C')); },
    capunte: d => { const x = quien().diario?.[f]?.x?.[d.u]; if (x) { mm = x.m; pCantidad({ ...x, u0: d.u, ...(x.k ? { g: Math.round(x.q * 1000) / 10 } : {}) }); } },
    cparte: d => pParte(d.m), cplato: d => { const l = M.lunesDe(f); verPlato(M.entre(l, f), d.m, quien().id); },
    cnada: d => { const z = quien().diario?.[f]?.[d.m]?.c, q = quien(), dd = f; cambia(() => K.ponParte(q, dd, d.m, { c: !z, q: 1 }), z ? 'Quitado' : 'Apuntado: nada'); },
    cfalta: () => { const c = cuenta(), q = quien(), dd = f; cambia(() => K.falta(q, dd, !c.no), c.no ? 'Marca quitada' : 'Ese día no contará para medir el gasto'); },
    cajusta: () => { const r = K.reajuste(cuenta()), q = quien(), dd = f; if (r) cambia(() => { for (const m of r.ms) K.ponParte(q, dd, m, { q: r.f }); }, 'Raciones ajustadas'); }
  };
  const cambio = t => { if (t.dataset.c !== 'comido') return; const q = quien(), dd = f, m = t.dataset.m, si = t.checked; cambia(() => K.ponParte(q, dd, m, { c: si })); };
  return { vista, tarjeta, revision, acciones, cambio, lunes: () => M.lunesDe(f || hoy()), abreEn };
}
// Cuánto peso a la semana supone cada ritmo, para elegirlo
// La barra para elegir a qué ritmo cambiar de peso, y lo que supone en comida. La usan Perfil, el alta y Progreso
export const textoRitmo = p => RANGO[p.objetivo] ? p.prog === 'manual' ? 'Calorías puestas a mano' : `${deci(ritmoDe(p))} % del peso a la semana` : '';
export const diceRitmo = (obj, pct, peso) => { const g = pct / 100 * peso; return `<b>${deci(pct)} % del peso a la semana</b><span>Unos ${miles(Math.round(g * 100) * 10)} g a la semana, ${kg(g * 30.4 / 7)} kg al mes. ${pct > RANGO[obj].bueno + .001 ? obj === 'perder' ? 'Es rápido: se pierde más músculo y se pasa más hambre.' : 'Es rápido: gran parte de lo que se gana es grasa.' : pct < RITMO[obj].suave - .001 ? 'Es muy suave: se nota poco, pero cuesta menos.' : 'Es un ritmo recomendado.'}</span>`; };
export const mandoRitmo = (obj, pct, peso, id) => `<label for="${id}">¿A qué ritmo?</label><input id="${id}" name="${id}" type="range" min="${RANGO[obj].min}" max="${RANGO[obj].max}" step="0.05" value="${pct}"><div class="extremos" aria-hidden="true"><span>Más despacio</span><span>Más rápido</span></div><p class="ritmo" id="${id}-t">${diceRitmo(obj, pct, peso)}</p>`;
export const mueveRitmo = (r, obj, pct, peso) => { const t = r.parentElement.querySelector('.ritmo'); t.innerHTML = diceRitmo(obj, pct, peso); r.setAttribute('aria-valuetext', `${deci(pct)} % del peso a la semana`); };
export const cifrasDe = (p, propio) => { const o = objetivos(p), d = Math.round(o.kcal - o.gasto); return `<dl class="cuatro">${[['Calorías', miles(o.kcal), ''], ['Proteína', miles(o.prot), ' g'], ['Hidratos', miles(o.hid), ' g'], ['Grasa', miles(o.grasa), ' g']].map(([n, v, u]) => `<div><dt>${n}</dt><dd>${v}${u}</dd></div>`).join('')}</dl><p class="suave">Al día, de media. ${Math.abs(d) < 15 ? `Lo mismo que ${propio ? 'gastas' : 'gasta'}` : `${miles(Math.abs(d))} kcal ${d < 0 ? 'menos' : 'más'} de lo que ${propio ? 'gastas' : 'gasta'}`}.</p>${p.prog === 'medias' && p.antes === 'manual' ? '<p><b>Las calorías dejan de estar puestas a mano: salen del ritmo.</b></p>' : ''}${o.avisos.map(a => `<p><b>${esc(a)}</b></p>`).join('')}`; };
