// «¿Qué te gusta?»: marcar platos de uno en uno (botones o deslizando) o en lista, y copiar el resultado.
import * as M from './motor.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { RECETAS, POR_ID, ORIGENES } from './datos/recetas.js';
import { esc, minus, ico, aviso, fotoPlato } from './comun.js';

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
  // «Me gusta» y «No me gusta» incluyen «Me encanta» y «No lo como»: así lo leen las herramientas que usan este texto
  return ['Mis marcas de MyDiet', l('Me gusta', [...con(2), ...con(1)]), l('No me gusta', [...con(-1), ...con(-2)]), `Sin marcar: ${con(0).length}`, l('Platos que me encantan', con(2)), l('Platos que no como', con(-2)), l('Alimentos que me encantan', al(4)), l('Alimentos que me gustan poco', al(1)), l('Alimentos que no como', al(0))].filter(Boolean).join('\n\n');
}

export function creaProbar({ app, estado, guarda, fi, volver }) {
  const $ = s => app.querySelector(s);
  let filtro = '', modo = 'uno', cola = [], hechos = [];
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visibles = () => ORDEN.filter(r => sirve(estado(), r) && (!filtro || de(r) === filtro || r.m === filtro));
  const rellena = () => { cola = visibles().filter(r => !M.marcaDe(estado(), r.id)).map(r => r.id); };
  const lista = r => { const n = M.ingredientes(r, subsDe(estado(), r) || {}).map(i => minus(ALIMENTOS[i.k].nombre)); return n.length > 7 ? `${n.slice(0, 6).join(', ')} y ${n.length - 6} más` : n.join(', '); };
  const dibuja = (r, sizes) => { const k = M.ingredientes(r, subsDe(estado(), r) || {}).map(i => i.k); return fotoPlato(r.id, k, fi, sizes, k.some((x, i) => x !== r.ing[i].k && (r.ing[i].r || r.ing[i].g >= 40))); };
  const cuando = r => ({ CN: 'Comida o cena', C: 'Comida', N: 'Cena', D: 'Desayuno', M: 'Merienda' })[r.m];

  const tarjeta = (r, clase) => `<article class="carta ${clase}" ${clase === 'sig' ? 'aria-hidden="true"' : ''}>${dibuja(r, '(min-width: 620px) 580px, 100vw')}
    <div class="txt"><p class="suave">${cuando(r)}, ${r.min} min</p><h2>${esc(nombreDe(estado(), r))}</h2><p class="suave lleva">${esc(lista(r))}</p></div>
    <span class="sello si" aria-hidden="true">Me gusta</span><span class="sello no" aria-hidden="true">No me gusta</span></article>`;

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
    if (!a) m.insertAdjacentHTML('afterbegin', `<div class="vacio"><span class="redondo gr">${ico('ok')}</span><h2>No queda ninguno por marcar${filtro ? ' aquí' : ''}</h2><p>Los que te gustan entran en tus próximos menús. Copia tus marcas y pégaselas a Claude para que busque más platos así.</p></div>`);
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
    const desde = c.style.transform || 'none', w = innerWidth, dx = v ? v * Math.max(w * 1.15, 480) : 0;
    const ms = v && vel ? Math.min(260, Math.max(140, (Math.abs(dx) - Math.abs(x)) / Math.abs(vel))) : 240;
    const an = quieto() ? c.animate([{ opacity: 1 }, { opacity: 0 }], 120) : c.animate(v ? [{ transform: desde }, { transform: `translateX(${dx}px) rotate(${v * 12}deg)` }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(24px) scale(.97)', opacity: 0 }], { duration: ms, easing: vel ? 'linear' : 'cubic-bezier(.23,1,.32,1)' });
    an.onfinish = an.oncancel = () => c.remove();
    mazo(); di(`${POR_ID[id].nombre}: ${v > 0 ? 'me gusta' : v < 0 ? 'no me gusta' : 'para luego'}. ${cola[0] ? `Ahora, ${POR_ID[cola[0]].nombre}` : 'No queda ninguno'}`);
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
  // En la lista, cada botón tiene dos niveles: un toque «Me gusta», otro «Me encanta»; un toque «No me gusta», otro «No lo como»
  const dice = { 2: 'Te encanta', 1: 'Te gusta', [-1]: 'No te gusta', [-2]: 'No lo comes' };
  const fila = r => { const v = M.marcaDe(estado(), r.id), nom = esc(nombreDe(estado(), r)); return `<li class="marcaf"><span class="fila">${dibuja(r)}<span><b>${nom}</b><small>${cuando(r)}, ${r.min} min</small><small class="dicho">${dice[v] || ''}</small></span></span><span class="dos" role="group" aria-label="${nom}">${[[-1, 'cerrar', 'No me gusta', 'No lo como'], [1, 'corazon', 'Me gusta', 'Me encanta']].map(([n, i, t, t2]) => { const on = Math.sign(v) === n, mas = on && Math.abs(v) === 2; return `<button type="button" class="redondo ${n > 0 ? 'si' : 'no'} ${mas ? 'mas' : ''}" data-p="fila" data-id="${r.id}" data-v="${n}" aria-pressed="${on}" aria-label="${on && !mas ? `${t}. Otro toque: ${t2.toLowerCase()}` : mas ? t2 : t}">${ico(i)}</button>`; }).join('')}</span></li>`; };

  function vista() {
    const uno = modo === 'uno';
    return `<div class="probar ${uno ? 'uno' : ''}"><header class="cab"><button type="button" class="redondo" data-p="volver" aria-label="Volver al perfil">${ico('atras')}</button><h1 tabindex="-1">¿Qué te gusta?</h1><button type="button" class="redondo" data-p="modo" aria-label="${uno ? 'Ver en lista' : 'Ver de uno en uno'}">${ico(uno ? 'filas' : 'cartas')}</button></header>
    <div class="op corre" role="group" aria-label="Qué platos ver">${FILTROS.map(([k, n]) => `<button type="button" data-p="filtro" data-k="${k}" aria-pressed="${k === filtro}">${n}</button>`).join('')}</div>
    <div class="avance"><span id="pcuenta"></span><button type="button" class="b tx" data-p="copiar">Copiar mis marcas</button><div class="progreso" role="progressbar" aria-label="Platos marcados" aria-valuemin="0"><i></i></div></div>
    ${uno ? `<div class="mazo"></div><div class="manda"><button type="button" class="redondo gr2" data-p="deshacer" aria-label="Volver al anterior">${ico('vuelta')}</button><button type="button" class="b no" data-p="no">${ico('cerrar')}No</button><button type="button" class="b" data-p="si">${ico('corazon')}Me gusta</button><button type="button" class="redondo gr2" data-p="paso" aria-label="Dejar para luego">${ico('sigue')}</button></div><p class="oculto" id="pdice" role="status"></p>`
      : `<ul class="filas">${visibles().map(fila).join('')}</ul>`}</div>`;
  }
  function pinta() { app.innerHTML = vista(); if (modo === 'uno') mazo(); else cuenta(); }
  app.addEventListener('click', ev => {
    const b = ev.target.closest('[data-p]'); if (!b) return; const d = b.dataset;
    if (d.p === 'volver') volver();
    if (d.p === 'si') decide(1); if (d.p === 'no') decide(-1); if (d.p === 'paso') decide(0); if (d.p === 'deshacer') deshace();
    if (d.p === 'copiar') copia();
    if (d.p === 'modo') { modo = modo === 'uno' ? 'lista' : 'uno'; hechos = []; rellena(); pinta(); scrollTo(0, 0); $('[data-p=modo]').focus({ preventScroll: true }); }
    if (d.p === 'filtro') { const x = $('.corre').scrollLeft; filtro = d.k; hechos = []; rellena(); pinta(); $('.corre').scrollLeft = x; const n = $(`[data-p=filtro][data-k="${filtro}"]`); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (d.p === 'fila') { const e = estado(), v = +d.v, ya = M.marcaDe(e, d.id), nuevo = Math.sign(ya) !== v ? v : Math.abs(ya) === 1 ? 2 * v : 0; M.marcar(e, d.id, nuevo); guarda(); const li = b.closest("li"); li.outerHTML = fila(POR_ID[d.id]); $(`[data-p=fila][data-id="${d.id}"][data-v="${v}"]`)?.focus({ preventScroll: true }); cuenta(); }
  });
  return { pinta, abre() { hechos = []; modo = 'uno'; filtro = ''; rellena(); } };
}
