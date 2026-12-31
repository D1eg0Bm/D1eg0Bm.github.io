// Pantallas del contador: el día, apuntar lo que se come, el peso y la revisión semanal. Las cuentas están en contador.js y nutricion.js
import * as M from './motor.js';
import * as K from './contador.js';
import { objetivos, tendencia, tocaRevisar, mideGasto, RITMO, MIN_COMIDA } from './nutricion.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { POR_ID } from './datos/recetas.js';
import { esc, minus, ico, aviso } from './comun.js';
const $ = (s, d) => d.querySelector(s);
export const miles = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
const kg = (x, d = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d }), deci = x => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const leeNum = v => { const x = Number(String(v ?? '').trim().replace(',', '.')); return String(v ?? '').trim() === '' ? NaN : x; };
const TRAS = { D: 'al desayuno', C: 'a la comida', M: 'a la merienda', N: 'a la cena' };
export const DIETAS = { equilibrada: ['Equilibrada', 'Un 30 % de la energía en grasa. Va bien a casi todo el mundo'], hidratos: ['Más hidratos', 'Un 25 % en grasa. Para quien entrena mucho o le pide el cuerpo pan, arroz y pasta'], grasas: ['Más grasas y menos hidratos', 'Un 36 % en grasa. Para quien se queda más lleno con huevos, aguacate o frutos secos'] };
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
    const p = yo().perfil; if (!p.dieta) return `<div class="nota-b"><p><b>Elige tu dieta.</b> ${p.simple ? '¿Equilibrada, con más hidratos o con más grasas?' : 'Dinos si la quieres equilibrada, con más hidratos o con más grasas, y a qué ritmo quieres ir.'}</p><button type="button" class="b" data-a="objetivo">Elegir</button></div>`;
    const xs = e().personas.filter(x => x.id !== yo().id && !x.perfil.dieta && !ligada(x.id));
    return xs.length ? `<div class="nota-b"><p><b>${xs.length > 1 ? 'Hay dietas por elegir.' : `Elige la dieta de ${esc(nombre(xs[0]))}.`}</b> Cada uno puede llevar la suya, aunque comáis lo mismo.</p><div class="botones">${xs.map(x => `<button type="button" class="b" data-a="objetivo" data-q="${x.id}">${xs.length > 1 ? esc(nombre(x)) : 'Elegir'}</button>`).join('')}</div></div>` : '';
  };
  // ——— Tarjeta de Hoy
  function tarjeta() {
    const q = yo(), c = cuenta(q, hoy()), r = c.meta.kcal - c.comido[0], p = q.perfil;
    const rev = !p.simple && tocaRevisar(p, hoy()) && K.revision(e(), q, hoy());
    return `<section class="conta"><button type="button" class="ver2" data-a="contador" aria-label="Abrir el contador. ${r >= 0 ? 'Te quedan' : 'Te pasas'} ${miles(Math.abs(r))} kilocalorías"><span class="kcal"><small>${r >= 0 ? 'Te quedan' : 'Te pasas'}</small><b>${miles(Math.abs(r))}</b> kcal</span><span class="suave">${miles(c.comido[0])} de ${miles(c.meta.kcal)}</span>${ico('sigue')}</button>${lineaKcal(c)}${tres(c)}
    <div class="botones"><button type="button" class="b sec" data-a="capuntar">Apuntar comida</button>${p.simple ? '' : `<button type="button" class="b sec" data-a="cpeso">Apuntar peso</button>`}</div></section>
    ${preguntas()}
    ${rev?.listo ? `<button type="button" class="fila suelta" data-a="crevision"><span class="redondo">${ico('vuelta')}</span><span><b>Tu revisión de la semana está lista</b><small>Tus objetivos se ajustan a tu gasto real</small></span>${ico('sigue')}</button>` : ''}`;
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
    ${vacio ? `<div class="hueco2"><p class="suave">${x.nada ? 'Nada.' : x.fuera ? c.f < hoy() ? `Ese día ${deMi() ? 'comiste' : 'comió'} fuera y no está apuntado.` : `${deMi() ? 'Comes' : 'Come'} fuera. Apunta aquí lo que ${deMi() ? 'comas' : 'coma'}.` : 'No hay nada apuntado.'}</p>${x.nada ? `<button type="button" class="b tx" data-a="cnada" data-m="${x.m}">Quitar</button>` : c.f <= hoy() && x.m !== 'M' ? `<button type="button" class="b tx" data-a="cnada" data-m="${x.m}">No ${deMi() ? 'comí' : 'comió'} nada</button>` : ''}</div>` : `<ul class="filas">${x.n ? filaMenu(c, x) : ''}${xs.map(filaX).join('')}</ul>`}</section>`;
  }
  function vista() {
    if (!f || f > tope()) f = hoy(); if (!persona(id)) id = yo().id;
    const q = quien(), c = cuenta(), pasado = f < hoy(), futuro = f > hoy(), r = c.meta.kcal - c.comido[0], fin = c.comido[0] + c.queda[0];
    const gente = e().personas.filter(x => !ligada(x.id)), aj = !pasado && !futuro && K.reajuste(c), te = deMi() ? 'te' : 'le';
    const gran = pasado ? [`${deMi() ? 'Comiste' : 'Comió'}`, c.comido[0]] : futuro ? ['Previsto', c.queda[0]] : r >= 0 ? [`${te === 'te' ? 'Te' : 'Le'} quedan`, r] : [`${te === 'te' ? 'Te' : 'Se'} pasa${te === 'te' ? 's' : ''}`, -r];
    return `<header class="cab cvolver"><button type="button" class="redondo" data-pest="hoy" aria-label="Volver a Hoy">${ico('atras')}</button><h1>Contador</h1></header>
    ${gente.length > 1 ? `<div class="op" role="group" aria-label="Persona">${gente.map(x => `<button type="button" data-a="cquien" data-q="${x.id}" aria-pressed="${x === q}">${esc(nombre(x))}</button>`).join('')}</div>` : ''}
    <div class="navdia"><button type="button" class="redondo" data-a="cdia" data-d="-1" aria-label="Día anterior" ${M.entre(f, hoy()) >= K.GUARDA - 15 ? 'disabled' : ''}>${ico('atras')}</button><div aria-live="polite"><b>${dicho(f)}</b><small>${corta(f)}</small></div><button type="button" class="redondo gira" data-a="cdia" data-d="1" aria-label="Día siguiente" ${f >= tope() ? 'disabled' : ''}>${ico('atras')}</button></div>
    <section class="conta"><p class="kcal"><small>${gran[0]}</small><b>${miles(gran[1])}</b> kcal<span class="suave">${pasado || futuro ? `De ${miles(c.meta.kcal)}` : `${miles(c.comido[0])} de ${miles(c.meta.kcal)}`}</span></p>${lineaKcal(c)}${tres(c, futuro)}
    ${!pasado && !futuro && c.queda[0] ? `<p class="suave">Con lo que queda del menú ${deMi() ? 'acabas' : 'acaba'} en ${miles(fin)} kcal.</p>` : ''}${goloso(c)}</section>
    ${aj ? `<div class="nota-b"><p>${aj.pasa ? `<b>Con lo que queda ${deMi() ? 'te pasarías' : 'se pasaría'} ${miles(aj.pasa)} kcal.</b> ${deMi() ? 'Sírvete' : 'Sírvele'} el ${Math.round(aj.f * 100)} % de ${junta(aj.ms.map(m => minus(M.NOMBRE_MOMENTO[m])))}${aj.queda > c.meta.kcal * .01 ? ` y ${deMi() ? 'te pasarás' : 'se pasará'} solo ${miles(aj.queda)}` : ' y cuadra'}.` : `<b>Ya cabe la ración entera</b> de ${junta(aj.ms.map(m => minus(M.NOMBRE_MOMENTO[m])))}.`}</p><button type="button" class="b" data-a="cajusta">${aj.pasa ? 'Ajustar lo que queda' : 'Poner la ración entera'}</button></div>` : ''}
    ${c.comidas.map(x => momento(c, x)).join('')}
    ${futuro ? '' : `<button type="button" class="b tx" data-a="cfalta" aria-pressed="${c.no}">${c.no ? 'Marcado: falta algo por apuntar. Quitar la marca' : pasado ? 'Ese día falta algo por apuntar' : 'Hoy no voy a apuntarlo todo'}</button>`}
    ${semana(q)}${q.perfil.simple ? `<section><h2>Peso y gasto</h2><p class="suave">${deMi() ? 'Tu' : 'Su'} ración sale de la edad y el sexo. Con el peso y la altura, los objetivos serían ${deMi() ? 'tuyos' : 'suyos'} de verdad y se irían ajustando.</p><div class="botones" style="margin-top:12px"><button type="button" class="b sec" data-a="datos" data-q="${q.id}">Poner peso y altura</button></div></section>` : peso(q) + gasto(q)}${numeros(q)}`;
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
  // Peso: los puntos son lo que marca la báscula y la línea, la tendencia
  function peso(q) {
    const ps = tendencia(q.perfil.pesos).filter(x => M.entre(x.f, hoy()) <= 120), u = ps.at(-1), hace = ps.filter(x => M.entre(x.f, u?.f) >= 6 && M.entre(x.f, u?.f) <= 21)[0], r = K.revision(e(), q, hoy()), pasa = r?.listo ? r.kgSemana : hace && (u.t - hace.t) / M.entre(hace.f, u.f) * 7;
    const boton = `<div class="botones"><button type="button" class="b sec" data-a="cpeso">${ico('mas')}Apuntar peso</button></div>`;
    if (ps.length < 2) return `<section><h2>Peso</h2><p class="suave">${ps.length ? `${corta(u.f)}: ${kg(u.kg)} kg. ` : ''}Pésate varios días a la semana, al levantarte. Aquí saldrá la tendencia, sin el vaivén de cada día.</p>${boton}</section>`;
    const W = 340, A = 150, I = 34, R = 8, T = 12, B = 22, vs = ps.flatMap(x => [x.kg, x.t]), lo = Math.floor((Math.min(...vs) - .3) * 2) / 2, hi = Math.ceil((Math.max(...vs) + .3) * 2) / 2, total = Math.max(1, M.entre(ps[0].f, u.f));
    const X = d => I + (W - I - R) * M.entre(ps[0].f, d) / total, Y = v => T + (A - T - B) * (hi - v) / (hi - lo);
    return `<section><h2>Peso</h2><p class="kcal"><b>${kg(u.t)}</b> kg<small>${pasa !== undefined ? `Tendencia: ${Math.abs(pasa) < .05 ? 'estable' : `${pasa < 0 ? 'bajando' : 'subiendo'} ${kg(Math.abs(pasa), 2)} kg a la semana`}` : 'De tendencia'}</small></p>
    <div class="grafica"><svg class="peso" viewBox="0 0 ${W} ${A}" role="img" aria-label="Tendencia del peso, de ${kg(ps[0].t)} a ${kg(u.t)} kilos">${[lo, (lo + hi) / 2, hi].map(v => `<line x1="${I}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${I - 6}" y="${Y(v) + 4}" text-anchor="end">${kg(v, 2)}</text>`).join('')}<text x="${I}" y="${A - 5}">${M.fecha(ps[0].f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</text><text x="${W - R}" y="${A - 5}" text-anchor="end">${M.fecha(u.f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</text>
    ${ps.map(x => `<circle class="pt" cx="${X(x.f).toFixed(1)}" cy="${Y(x.kg).toFixed(1)}" r="3"/>`).join('')}<path d="${ps.map((x, i) => `${i ? 'L' : 'M'}${X(x.f).toFixed(1)} ${Y(x.t).toFixed(1)}`).join('')}"/><circle class="fin" cx="${X(u.f).toFixed(1)}" cy="${Y(u.t).toFixed(1)}" r="4.5"/><circle class="mira" r="5" hidden/></svg><p class="suave peq" id="cpunto" aria-live="off">Los puntos son la báscula y la línea, la tendencia. Toca para ver cada día.</p></div>${boton}</section>`;
  }
  const faltan = r => junta([r.faltan.pesos ? `${r.faltan.pesos} ${r.faltan.pesos === 1 ? 'pesada' : 'pesadas'}` : '', r.faltan.comida ? `${r.faltan.comida} ${r.faltan.comida === 1 ? 'día' : 'días'} de comida completos` : '', !r.faltan.pesos && r.faltan.dias ? `que pasen ${r.faltan.dias} días más entre la primera pesada y la última` : ''].filter(Boolean));
  function gasto(q) {
    const r = K.revision(e(), q, hoy()), o = objetivos(q.perfil), toca = tocaRevisar(q.perfil, hoy());
    const hecho = 1 - (r.faltan.dias / 14 + r.faltan.pesos / 5 + r.faltan.comida / MIN_COMIDA) / 3;
    return `<section><h2>${deMi() ? 'Tu' : 'Su'} gasto diario</h2><p class="kcal"><b>${miles(o.gasto)}</b> kcal<small>${o.medido ? 'Medido con la comida apuntada y el peso' : 'Estimado con una fórmula, a la baja'}</small></p>
    ${r.listo ? toca ? `<button type="button" class="b" data-a="crevision">Hacer la revisión de la semana</button>` : `<p class="suave">La próxima revisión, el ${corta(M.sumaDias(q.perfil.revisa || hoy(), 7))}.</p>` : `<div class="progreso" role="progressbar" aria-label="Datos para medir el gasto" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(hecho * 100)}" style="margin:10px 0"><i style="transform:scaleX(${hecho.toFixed(2)})"></i></div><p class="suave">Para medir el de verdad ${r.faltan.pesos + r.faltan.comida === 1 ? 'falta' : 'faltan'} ${faltan(r)}. Cuentan los últimos 28 días.</p>`}</section>`;
  }
  function numeros(q) {
    const o = objetivos(q.perfil), p = q.perfil, g = x => x / o.kcal * 100, por = x => p.simple ? '' : `, ${deci(Math.round(x / p.peso * 10) / 10)} g por kilo`;
    return `<section><h2>${deMi() ? 'Tus objetivos' : 'Sus objetivos'}</h2><p class="suave">${p.simple ? `${DIETAS[p.dieta || 'equilibrada'][0]}. Media de un día.` : `${DIETAS[p.dieta || 'equilibrada'][0]}. ${Math.abs(o.ritmo) < .02 ? 'Para mantener el peso' : `Para ${o.ritmo < 0 ? 'bajar' : 'subir'} unos ${miles(Math.round(Math.abs(o.ritmo) * 100) * 10)} g a la semana`}.${o.entrenos && o.entrenos < 7 ? ' El día que se entrena suben los hidratos; el que no, bajan.' : ''}`}</p>
    <ul class="puntos tabla"><li><span>Calorías, como tope</span><b>${miles(o.kcal)} kcal</b></li><li><span>Proteína<small>${Math.round(g(o.prot * 4))} % de la energía${por(o.prot)}</small></span><b>${miles(o.prot)} g</b></li><li><span>Hidratos<small>${Math.round(g(o.hid * 4))} % de la energía${por(o.hid)}</small></span><b>${miles(o.hid)} g</b></li><li><span>Grasa<small>${Math.round(g(o.grasa * 9))} % de la energía${por(o.grasa)}</small></span><b>${miles(o.grasa)} g</b></li></ul>
    ${o.avisos.map(a => `<p class="nota-b">${esc(a)}</p>`).join('')}<div class="botones"><button type="button" class="b sec" data-a="objetivo" data-q="${q.id}">${p.simple ? 'Cambiar dieta' : 'Cambiar objetivo o dieta'}</button></div></section>`;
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
      if (inp && !(leeNum(inp.value) > 0 && leeNum(inp.value) <= 5000)) { aviso('Escribe la cantidad, entre 1 y 5000.'); return inp.focus(); }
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

  // ——— Peso
  function pPeso() {
    const q = pesa(), p = q.perfil, ps = [...p.pesos].sort((a, b) => a.f < b.f ? 1 : -1), hoyYa = ps.find(x => x.f === hoy());
    abre('Apuntar peso', `<form id="fcpeso" novalidate style="display:grid;gap:14px"><div class="campo"><label for="ckg">${q.id === yo().id ? 'Tu peso' : `Peso de ${esc(nombre(q))}`} hoy</label><span class="u"><input id="ckg" name="kg" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${hoyYa ? String(hoyYa.kg).replace('.', ',') : ''}" placeholder="${kg(ps[0]?.kg || p.peso)}"><i>kg</i></span></div><p class="error" id="ferr" role="alert"></p><p class="suave">Lo mejor: al levantarte, después de ir al baño y antes de desayunar. Un día suelto no dice nada; lo que cuenta es la tendencia.</p></form>
    ${ps.length ? `<details class="plega"><summary>Ver los pesos apuntados</summary><ul class="puntos tabla">${ps.slice(0, 60).map(x => `<li><span>${corta(x.f)}</span><b>${kg(x.kg)} kg</b><button type="button" class="redondo chico" data-borra="${x.f}" aria-label="Borrar el del ${corta(x.f)}">${ico('borrar')}</button></li>`).join('')}</ul></details>` : ''}`, '<button type="submit" form="fcpeso" class="b">Guardar</button>');
    $('#fcpeso', panel).onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); const v = Math.round(leeNum($('#ckg', panel).value) * 10) / 10; if (!(v >= 35 && v <= 250)) { $('#ferr', panel).textContent = 'Escribe el peso en kilos, entre 35 y 250.'; return $('#ckg', panel).focus(); } cierra(); cambia(() => { 
      p.pesos = [...p.pesos.filter(x => x.f !== hoy()), { f: hoy(), kg: v }];
      // Si la tendencia ya se ha alejado un kilo del peso con el que se calculó todo, se pone al día
      const t = Math.round(tendencia(p.pesos).at(-1).t * 10) / 10; if (p.pesos.length < 3 || Math.abs(t - p.peso) < 1) return false; p.peso = t; recalcula(); return true;
    }, si => si ? 'Peso apuntado y raciones al día' : 'Peso apuntado'); };
    panel.querySelectorAll('[data-borra]').forEach(b => { b.onclick = () => { cambia(() => { p.pesos = p.pesos.filter(x => x.f !== b.dataset.borra); }, 'Peso borrado'); pPeso(); }; });
    $('#ckg', panel).focus({ preventScroll: true });
  }
  const enContador = () => !!$('.cvolver', app), pesa = () => enContador() ? quien() : yo();
  // ——— Revisión de la semana: el gasto medido cambia los objetivos
  function pRevision() {
    const q = pesa(), p = q.perfil, r = K.revision(e(), q, hoy()); if (!r?.listo) return cierra();
    const a = objetivos(p), nuevo = { ...p, peso: r.peso, gasto: { k: r.k, f: hoy() } }, b = objetivos(nuevo), dif = r.k - a.gasto, quiere = b.ritmo, va = r.kgSemana;
    const lin = (n, x, y, u) => `<li><span>${n}</span><b>${Math.round(x) === Math.round(y) ? `${miles(y)} ${u}` : `${miles(x)} → ${miles(y)} ${u}`}</b></li>`, ks = v => Math.abs(v) < .05 ? 'estable' : `${v < 0 ? 'baja' : 'sube'} ${kg(Math.abs(v), 2)} kg a la semana`;
    abre('Revisión de la semana', `<p>En estos ${r.largo} días has comido una media de ${miles(r.come)} kcal y tu peso ${ks(va)}. ${Math.abs(dif) < 15 ? 'Tu gasto sigue igual.' : `Eso quiere decir que gastas ${dif > 0 ? 'más' : 'menos'} de lo que se había calculado.`}</p>
    <ul class="puntos tabla">${lin('Gasto diario', a.gasto, b.gasto, 'kcal')}${lin('Calorías, como tope', a.kcal, b.kcal, 'kcal')}${lin('Proteína', a.prot, b.prot, 'g')}${lin('Hidratos', a.hid, b.hid, 'g')}${lin('Grasa', a.grasa, b.grasa, 'g')}</ul>
    <p class="suave">Con esto ${Math.abs(quiere) < .02 ? 'mantendrías el peso' : `tu peso ${quiere < 0 ? 'bajaría' : 'subiría'} unos ${miles(Math.round(Math.abs(quiere) * 100) * 10)} g a la semana`}. El cambio es gradual: sube 100 kcal como mucho y baja hasta 150. ${Object.values(e().semanas).some(s => s.compra.veces && s.lunes === M.lunesDe(hoy())) ? 'La semana que ya está comprada no cambia.' : ''}</p>`, '<button type="button" class="b sec" data-x="luego">Ahora no</button><button type="button" class="b" data-x="si">Aplicar</button>');
    $('[data-x=luego]', panel).onclick = () => { cierra(); cambia(() => { p.revisa = hoy(); }, 'La siguiente, dentro de una semana'); };
    $('[data-x=si]', panel).onclick = () => { cierra(); cambia(() => { p.gasto = { k: r.k, f: hoy() }; p.revisa = hoy(); p.peso = r.peso; recalcula(); }, 'Objetivos al día y raciones ajustadas'); };
  }
  // Tocar la gráfica del peso enseña el día más cercano
  app.addEventListener('pointerdown', mira); app.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' || ev.buttons) mira(ev); });
  function mira(ev) {
    const s = ev.target.closest?.('svg.peso'); if (!s) return; const r = s.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 340, pts = [...s.querySelectorAll('.pt')]; let i = 0; pts.forEach((p, j) => { if (Math.abs(p.cx.baseVal.value - x) < Math.abs(pts[i].cx.baseVal.value - x)) i = j; });
    const d = tendencia(quien().perfil.pesos).filter(z => M.entre(z.f, hoy()) <= 120)[i]; if (!d) return; const m = $('.mira', s); m.removeAttribute('hidden'); m.setAttribute('cx', pts[i].getAttribute('cx')); m.setAttribute('cy', pts[i].getAttribute('cy')); $('#cpunto', app).textContent = `${corta(d.f)}: ${kg(d.kg)} kg en la báscula, ${kg(d.t)} de tendencia.`;
  }

  const acciones = {
    contador: () => abreEn(), cver: d => { f = d.f; pinta(); scrollTo(0, 0); }, cquien: d => { id = d.q; pinta(); },
    cdia: d => { const n = M.sumaDias(f, +d.d); if (n <= tope()) { f = n; pinta(); } },
    capuntar: d => { if (!enContador()) { f = hoy(); id = yo().id; } pBuscar(d.m || (f === hoy() ? ahoraToca() : 'C')); },
    capunte: d => { const x = quien().diario?.[f]?.x?.[d.u]; if (x) { mm = x.m; pCantidad({ ...x, u0: d.u, ...(x.k ? { g: Math.round(x.q * 1000) / 10 } : {}) }); } },
    cparte: d => pParte(d.m), cplato: d => { const l = M.lunesDe(f); verPlato(M.entre(l, f), d.m, quien().id); },
    cnada: d => { const z = quien().diario?.[f]?.[d.m]?.c, q = quien(), dd = f; cambia(() => K.ponParte(q, dd, d.m, { c: !z, q: 1 }), z ? 'Quitado' : 'Apuntado: nada'); },
    cfalta: () => { const c = cuenta(), q = quien(), dd = f; cambia(() => K.falta(q, dd, !c.no), c.no ? 'Marca quitada' : 'Ese día no contará para medir el gasto'); },
    cajusta: () => { const r = K.reajuste(cuenta()), q = quien(), dd = f; if (r) cambia(() => { for (const m of r.ms) K.ponParte(q, dd, m, { q: r.f }); }, 'Raciones ajustadas'); },
    cpeso: pPeso, crevision: pRevision
  };
  const cambio = t => { if (t.dataset.c !== 'comido') return; const q = quien(), dd = f, m = t.dataset.m, si = t.checked; cambia(() => K.ponParte(q, dd, m, { c: si })); };
  return { vista, tarjeta, acciones, cambio, lunes: () => M.lunesDe(f || hoy()) };
}
// Cuánto peso a la semana supone cada ritmo, para elegirlo
export const textoRitmo = (obj, r, peso) => `${deci(RITMO[obj][r])} % del peso${peso ? `, unos ${miles(Math.round(RITMO[obj][r] / 100 * peso * 100) * 10)} g` : ''} a la semana`;
