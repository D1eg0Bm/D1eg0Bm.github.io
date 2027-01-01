// «¿Qué te gusta?»: marcar platos de uno en uno (botones o deslizando) o en lista, y copiar el resultado.
import * as M from './motor.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { RECETAS, POR_ID, ORIGENES } from './datos/recetas.js';
import { esc, minus, ico, aviso, fotoPlato } from './comun.js';
import { capasDe } from './cambios.js';

const FILTROS = [['', 'Todos'], ...Object.entries(ORIGENES), ['D', 'Desayunos'], ['M', 'Meriendas'], ['B', 'Los de siempre']];
const de = r => r.o || 'B';
// No se pregunta por platos que llevan algo que no quieres comer, salvo que sea un acompañante que se puede cambiar
const lunes = M.lunesDe(M.iso(new Date())), subsDe = (e, r) => M.arreglo([e], r, lunes), sirve = (e, r) => !!subsDe(e, r);
const nombreDe = (e, r) => M.nombrePlato({ r: r.id, subs: subsDe(e, r) || {} });
// Los nuevos primero, alternando de dónde vienen para que no salgan todos seguidos del mismo tipo
const ORDEN = (() => {
  const g = {}; for (const r of RECETAS) (g[de(r)] ??= []).push(r);
  const nuevos = RECETAS.filter(r => r.o), pos = r => (g[r.o].indexOf(r) + .5) / g[r.o].length;
  return [...nuevos.sort((a, b) => pos(a) - pos(b)), ...(g.B || [])];
})();
export const sinMarcar = (e, soloNuevos) => RECETAS.filter(r => sirve(e, r) && (!soloNuevos || r.o) && !M.marcaDe(e, r.id)).length;
export const marcados = (e, soloNuevos) => RECETAS.filter(r => sirve(e, r) && (!soloNuevos || r.o) && M.marcaDe(e, r.id)).length;

export function textoMarcas(e) {
  const con = v => ORDEN.filter(r => sirve(e, r) && M.marcaDe(e, r.id) === v).map(r => r.nombre), al = v => Object.keys(e.gustos).filter(k => e.gustos[k] === v).map(k => ALIMENTOS[k].nombre);
  const l = (t, xs) => xs.length ? `${t} (${xs.length}):\n${xs.map(x => `- ${x}`).join('\n')}` : '';
  return ['Mis marcas de MyDiet', l('Top', con(2)), l('Me gusta', con(1)), l('No', con(-1)), `Sin marcar: ${con(0).length}`, l('Alimentos que me encantan', al(4)), l('Alimentos que me gustan poco', al(1)), l('Alimentos que no como', al(0))].filter(Boolean).join('\n\n');
}

export function creaProbar({ app, estado, guarda, fi, volver }) {
  const $ = s => app.querySelector(s);
  let filtro = '', modo = 'uno', cola = [], hechos = [], texto = '', tocados = new Set();
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visibles = () => ORDEN.filter(r => sirve(estado(), r) && (!filtro || de(r) === filtro || r.m === filtro));
  const rellena = () => { cola = visibles().filter(r => !M.marcaDe(estado(), r.id)).map(r => r.id); };
  const lista = r => { const n = M.ingredientes(r, subsDe(estado(), r) || {}).map(i => minus(ALIMENTOS[i.k].nombre)); return n.length > 7 ? `${n.slice(0, 6).join(', ')} y ${n.length - 6} más` : n.join(', '); };
  const dibuja = (r, sizes) => { const s = subsDe(estado(), r) || {}; return fotoPlato(r.id, M.ingredientes(r, s).map(i => i.k), fi, sizes, capasDe(r, s)); };
  const cuando = r => ({ CN: 'Comida o cena', C: 'Comida', N: 'Cena', D: 'Desayuno', M: 'Merienda' })[r.m];

  const tarjeta = (r, clase) => `<article class="carta ${clase}" ${clase === 'sig' ? 'aria-hidden="true"' : ''}>${dibuja(r, '(min-width: 620px) 580px, 100vw')}
    <div class="txt"><p class="suave">${cuando(r)}, ${r.min} min</p><h2>${esc(nombreDe(estado(), r))}</h2><p class="suave lleva">${esc(lista(r))}</p></div>
    <span class="sello si" aria-hidden="true">Me gusta</span><span class="sello no" aria-hidden="true">No</span></article>`;

  function cuenta() {
    const v = visibles(), n = v.filter(r => M.marcaDe(estado(), r.id)).length, t = $('#pcuenta'); if (!t) return;
    t.textContent = `${n} de ${v.length} marcados`; const b = $('.progreso'); b.setAttribute('aria-valuenow', n); b.setAttribute('aria-valuemax', v.length); b.firstElementChild.style.transform = `scaleX(${n / (v.length || 1)})`;
    $('[data-p=copiar]').hidden = !marcados(estado());
  }
  function mazo() {
    const m = $('.mazo'), a = POR_ID[cola[0]], b = POR_ID[cola[1]];
    m.querySelectorAll('.carta:not(.vuela)').forEach(x => x.remove());
    m.querySelector('.vacio')?.remove();
    $('.manda').hidden = !a;
    if (!a) m.insertAdjacentHTML('afterbegin', `<div class="vacio"><span class="redondo gr">${ico('ok')}</span><h2>No queda ninguno por marcar${filtro ? ' aquí' : ''}</h2><p>Los Top saldrán más y los que no quieres, nunca. Copia tus marcas y pégaselas a Claude para que busque más platos así.</p></div>`);
    else m.insertAdjacentHTML('afterbegin', (b ? tarjeta(b, 'sig') : '') + tarjeta(a, 'top'));
    $('[data-p=deshacer]').disabled = !hechos.length;
    cuenta();
  }
  const di = t => { const x = $('#pdice'); if (x) x.textContent = t; };

  // La tarjeta sale volando mientras la siguiente ya responde
  function decide(v, x = 0, vel = 0) {
    const id = cola[0]; if (!id) return;
    const c = $('.carta.top'), e = estado();
    hechos.push({ id, antes: e.notas[id], paso: !v });
    cola.shift(); if (v) { M.marcar(e, id, v); guarda(); } else cola.push(id);
    c.classList.remove('top'); c.classList.add('vuela'); c.setAttribute('aria-hidden', 'true');
    const desde = c.style.transform || 'none', w = innerWidth, dx = v ? Math.sign(v) * Math.max(w * 1.15, 480) : 0;
    const ms = v && vel ? Math.min(260, Math.max(140, (Math.abs(dx) - Math.abs(x)) / Math.abs(vel))) : 240;
    const an = quieto() ? c.animate([{ opacity: 1 }, { opacity: 0 }], 120) : c.animate(v === 2 ? [{ transform: desde }, { transform: 'translateY(-115%) scale(.96)' }] : v ? [{ transform: desde }, { transform: `translateX(${dx}px) rotate(${v * 12}deg)` }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(24px) scale(.97)', opacity: 0 }], { duration: ms, easing: vel ? 'linear' : 'cubic-bezier(.23,1,.32,1)' });
    an.onfinish = an.oncancel = () => c.remove();
    mazo(); di(`${POR_ID[id].nombre}: ${v ? M.PLATO[v] : 'para luego'}. ${cola[0] ? `Ahora, ${POR_ID[cola[0]].nombre}` : 'No queda ninguno'}`);
  }
  function deshace() {
    const h = hechos.pop(); if (!h) return;
    const e = estado(); if (h.antes === undefined) delete e.notas[h.id]; else e.notas[h.id] = h.antes;
    guarda(); cola = [h.id, ...cola.filter(x => x !== h.id)]; mazo(); di(`Vuelve ${POR_ID[h.id].nombre}`);
  }

  // Mientras el dedo toca, la tarjeta va con él. Al soltar deciden la distancia o la velocidad.
  let g = null;
  const mueve = (c, x) => { c.style.transform = `translateX(${x}px) rotate(${x / 26}deg)`; c.querySelector('.si').style.opacity = Math.min(1, Math.max(0, x / 90)); c.querySelector('.no').style.opacity = Math.min(1, Math.max(0, -x / 90)); };
  function vuelve(c) { c.classList.add('suelta-c'); mueve(c, 0); }
  app.addEventListener('pointerdown', ev => {
    const c = ev.target.closest?.('.carta.top'); if (!c || g || (ev.pointerType === 'mouse' && ev.button)) return;
    const x0 = new DOMMatrix(getComputedStyle(c).transform).m41; // si volvía a su sitio, se agarra donde está
    c.classList.remove('suelta-c'); if (x0) mueve(c, x0);
    g = { c, id: ev.pointerId, x: ev.clientX - x0, y: ev.clientY, dx: x0, va: !!x0, h: [[ev.timeStamp, ev.clientX]] };
  });
  app.addEventListener('pointermove', ev => {
    if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x;
    if (!g.va) { if (Math.abs(dx) < 8) return; g.va = true; g.x += Math.sign(dx) * 8; g.c.setPointerCapture(ev.pointerId); }
    g.dx = ev.clientX - g.x; mueve(g.c, g.dx);
    g.h.push([ev.timeStamp, ev.clientX]); g.h = g.h.filter(p => ev.timeStamp - p[0] < 90);
  });
  const suelta = ev => {
    if (!g || ev.pointerId !== g.id) return;
    const { c, dx, h, va } = g; g = null; if (c.hasPointerCapture(ev.pointerId)) c.releasePointerCapture(ev.pointerId); if (!c.isConnected || !va) return;
    const p = h[0], dt = ev.timeStamp - p[0], vel = dt > 0 && dt < 160 ? (ev.clientX - p[1]) / dt : 0, lado = Math.sign(dx);
    const lejos = Math.abs(dx) > c.offsetWidth * .33 && vel * lado > -.2, rapido = Math.abs(dx) > 24 && vel * lado > .45;
    if (ev.type !== 'pointercancel' && lado && (lejos || rapido)) decide(lado, dx, vel); else vuelve(c);
  };
  app.addEventListener('pointerup', suelta); app.addEventListener('pointercancel', suelta);
  app.addEventListener('dragstart', ev => { if (ev.target.closest?.('.carta')) ev.preventDefault(); });

  async function copia() {
    const t = textoMarcas(estado());
    try { await navigator.clipboard.writeText(t); aviso('Copiado. Pégalo en el chat con Claude'); }
    catch { prompt('Copia este texto:', t); }
  }
  const fila = r => { const v = M.marcaDe(estado(), r.id), nom = esc(nombreDe(estado(), r)); return `<li class="marcaf"><span class="fila">${dibuja(r)}<span><b>${nom}</b><small>${cuando(r)}, ${r.min} min</small></span></span><span class="niv tres" role="group" aria-label="${nom}">${[-1, 1, 2].map(n => `<button type="button" class="m${n}" data-p="fila" data-id="${r.id}" data-v="${n}" aria-pressed="${v === n}">${M.PLATO[n]}</button>`).join('')}</span></li>`; };
  const ayuda = '<b>No</b>, nunca sale. <b>Top</b>, sale más.';

  // Buscar un plato para cambiar su marca. Busca en todos, da igual el filtro o si ya está marcado
  const MAX = 60;
  function busca() {
    const q = texto.trim(), caja = $('.probar'), res = $('#pres'); if (!caja) return;
    const buscaba = caja.classList.contains('busca'); caja.classList.toggle('busca', !!q); caja.classList.toggle('uno', !q && modo === 'uno');
    if (!q) {
      res.innerHTML = ''; $('#pn').textContent = ''; if (!buscaba) return;
      if (modo === 'lista') $('.todos').innerHTML = visibles().map(fila).join('');
      else if (tocados.size) { hechos = hechos.filter(h => !tocados.has(h.id)); const quedan = visibles().filter(r => !M.marcaDe(estado(), r.id)).map(r => r.id); cola = [...cola.filter(id => quedan.includes(id)), ...quedan.filter(id => !cola.includes(id))]; mazo(); }
      tocados.clear(); return cuenta();
    }
    const todos = M.buscaPlatos(q), xs = todos.filter(r => sirve(estado(), r)), no = todos.length - xs.length;
    $('#pn').textContent = xs.length ? xs.length === 1 ? '1 plato' : `${xs.length} platos` : no ? 'No sale en tus menús' : 'No hay ningún plato así';
    res.innerHTML = `${xs.length ? `<ul class="filas">${xs.slice(0, MAX).map(fila).join('')}</ul>` : ''}${xs.length > MAX ? `<p class="suave">Aquí están los ${MAX} primeros. Escribe algo más para afinar.</p>` : ''}${no ? `<p class="suave">${xs.length ? no === 1 ? 'Hay otro que no sale' : `Hay otros ${no} que no salen` : no === 1 ? 'Hay un plato, pero no sale' : `Hay ${no} platos, pero no salen`} porque ${no === 1 ? 'lleva' : 'llevan'} algo que no comes. Eso se cambia en Perfil, en «Mis gustos».</p>` : xs.length ? '' : '<p class="suave">Prueba con otra palabra o con algo que lleve, como «garbanzos».</p>'}`;
  }
  app.addEventListener('input', ev => { if (ev.target.id !== 'pq') return; texto = ev.target.value; busca(); scrollTo(0, 0); });
  app.addEventListener('submit', ev => { if (ev.target.id === 'fpq') { ev.preventDefault(); $('#pq').blur(); } }); // «Buscar» guarda el teclado

  function vista() {
    const uno = modo === 'uno';
    return `<div class="probar ${uno ? 'uno' : ''}"><header class="cab"><button type="button" class="redondo" data-p="volver" aria-label="Volver al perfil">${ico('atras')}</button><h1 tabindex="-1">¿Qué te gusta?</h1><button type="button" class="redondo" data-p="modo" aria-label="${uno ? 'Ver en lista' : 'Ver de uno en uno'}">${ico(uno ? 'filas' : 'cartas')}</button></header>
    <form id="fpq" class="buscap" role="search">${ico('lupa')}<input id="pq" type="search" maxlength="40" autocomplete="off" autocapitalize="off" enterkeyhint="search" aria-label="Busca un plato" placeholder="Busca un plato" value="${esc(texto)}"></form>
    <div class="op corre" role="group" aria-label="Qué platos ver">${FILTROS.map(([k, n]) => `<button type="button" data-p="filtro" data-k="${k}" aria-pressed="${k === filtro}">${n}</button>`).join('')}</div>
    <div class="avance"><span id="pcuenta"></span><button type="button" class="b tx" data-p="copiar">Copiar mis marcas</button><div class="progreso" role="progressbar" aria-label="Platos marcados" aria-valuemin="0"><i></i></div></div>
    ${uno ? `<div class="mazo"></div><div class="manda"><button type="button" class="b no" data-p="no">${ico('cerrar')}No</button><button type="button" class="b" data-p="si">${ico('corazon')}Me gusta</button><button type="button" class="b top" data-p="top">${ico('estrella')}Top</button><div class="otras"><button type="button" class="redondo" data-p="deshacer" aria-label="Volver al anterior">${ico('vuelta')}</button><p class="suave">${ayuda}</p><button type="button" class="redondo" data-p="paso" aria-label="Dejar para luego">${ico('sigue')}</button></div></div><p class="oculto" id="pdice" role="status"></p>`
      : `<p class="suave ayuda">${ayuda} Toca otra vez para quitar la marca.</p><ul class="filas todos">${visibles().map(fila).join('')}</ul>`}<div class="result"><p class="pn" id="pn" role="status"></p><p class="suave">${ayuda} Toca otra vez para quitar la marca.</p><div id="pres"></div></div></div>`;
  }
  function pinta() { app.innerHTML = vista(); if (modo === 'uno') mazo(); else cuenta(); if (texto.trim()) busca(); }
  app.addEventListener('click', ev => {
    const b = ev.target.closest('[data-p]'); if (!b) return; const d = b.dataset;
    if (d.p === 'volver') volver();
    if (d.p === 'si') decide(1); if (d.p === 'top') decide(2); if (d.p === 'no') decide(-1); if (d.p === 'paso') decide(0); if (d.p === 'deshacer') deshace();
    if (d.p === 'copiar') copia();
    if (d.p === 'modo') { modo = modo === 'uno' ? 'lista' : 'uno'; hechos = []; texto = ''; rellena(); pinta(); scrollTo(0, 0); $('[data-p=modo]').focus({ preventScroll: true }); }
    if (d.p === 'filtro') { const x = $('.corre').scrollLeft; filtro = d.k; hechos = []; rellena(); pinta(); $('.corre').scrollLeft = x; const n = $(`[data-p=filtro][data-k="${filtro}"]`); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (d.p === 'fila') { const e = estado(), v = +d.v; M.marcar(e, d.id, M.marcaDe(e, d.id) === v ? 0 : v); guarda(); tocados.add(d.id); const li = b.closest("li"); li.outerHTML = fila(POR_ID[d.id]); $(`[data-p=fila][data-id="${d.id}"][data-v="${v}"]`)?.focus({ preventScroll: true }); cuenta(); }
  });
  return { pinta, abre() { hechos = []; modo = 'uno'; filtro = ''; texto = ''; tocados.clear(); rellena(); } };
}
