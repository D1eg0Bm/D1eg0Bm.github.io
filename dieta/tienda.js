// Buscador de toda la comida de Mercadona. Sirve para añadir (con texto libre) y para cambiar un artículo por otro
// La usan la app y la lista que se envía: cada una pone su panel, su catálogo y lo que ya se ha añadido
import * as M from './motor.js';
import { SINTIENDA, esc, eur, kilos, formato, foto, ico, aviso } from './comun.js';
const $ = (s, d) => d.querySelector(s);
const DECASA = ['Papel higiénico', 'Papel de cocina', 'Detergente', 'Lavavajillas', 'Bolsas de basura', 'Gel de ducha', 'Champú', 'Pasta de dientes', 'Agua', 'Café'];
export function creaTienda({ panel, abre, datos }) {
  const cat = () => datos().cat, extra = () => datos().extra;
  // hay: lo que ya está añadido (no se propone otra vez); vacio: qué decir si se añade sin escribir nada
  return function pTienda({ titulo, campo, pista, libre, primero = [], fuera, elige, re, hay = extra, vacio = 'Escribe qué hace falta.' }) {
    abre(titulo, `<form id="fmas"><div class="campo"><label for="mq">${campo}</label><input id="mq" type="search" maxlength="60" autocomplete="off" enterkeyhint="${libre ? 'done' : 'search'}" placeholder="${pista}"></div></form><div id="mres"></div>`, libre ? '<button type="submit" form="fmas" class="b">Añadir</button>' : '', re);
    const q = $('#mq', panel), res = $('#mres', panel); let grupo = null, sub = 0, tope = 30;
    const filas = (ids, max = tope) => `<ul class="filas">${ids.slice(0, max).map(id => { const P = cat().productos[id], k = M.alimentoDe(cat(), id); return `<li><button type="button" class="fila" data-id="${id}">${foto(P, k)}<span><b>${esc(P.n)}</b><small>${formato(k, P, 1)}${P.t && P.uds > 1 && k !== 'huevo' ? ` (${kilos(P.t, P.l)})` : ''}, ${cat().fuera[id] ? SINTIENDA.toLowerCase() : eur(P.p)}</small></span>${ico(libre ? 'mas' : 'cambia')}</button></li>`; }).join('')}</ul>${ids.length > max ? `<button type="button" class="b sec" data-mas>Ver más</button>` : ''}`;
    const pon = () => {
      const v = q.value.trim(), casa = libre ? DECASA.filter(t => !hay().some(x => M.mismoExtra(x, { t, id: '' }))) : [];
      if (v) { const xs = M.buscarProductos(cat(), v).map(x => x.id).filter(id => id !== fuera); res.innerHTML = xs.length ? `<h3>${xs.length === 1 ? '1 producto' : `${xs.length} productos`} de Mercadona</h3>${filas(xs)}` : `<p class="suave">${libre ? 'No está entre la comida de Mercadona. Se añadirá tal como lo escribas.' : 'No hay ningún producto con ese nombre. Prueba con otra palabra.'}</p>`; return; }
      if (grupo !== null) { const [n, subs] = cat().grupos[grupo], ids = cat().orden.filter(id => { const s = cat().secciones[cat().sitio[id]]; return s[0] === grupo && s[1] === sub && id !== fuera; }); res.innerHTML = `<button type="button" class="b tx" data-g="" style="justify-self:start">${ico('atras')}Todos los pasillos</button><h3>${esc(n)}</h3><div class="op">${subs.map((s, i) => `<button type="button" data-s="${i}" aria-pressed="${i === sub}">${esc(s)}</button>`).join('')}</div>${filas(ids)}`; return; }
      res.innerHTML = `${casa.length ? `<h3>Para casa</h3><div class="op">${casa.map(t => `<button type="button" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}${primero.length ? `<h3>Parecidos</h3>${filas(primero)}` : ''}<h3>Por pasillos</h3><div class="op">${cat().grupos.map(([n], i) => `<button type="button" data-g="${i}">${esc(n)}</button>`).join('')}</div>`;
    };
    const arriba = () => { $('.pcue', panel).scrollTop = 0; };
    q.oninput = () => { tope = 30; pon(); };
    res.onclick = ev => {
      const b = ev.target.closest('button'), d = b?.dataset; if (!b) return;
      if (d.id || d.t) { elige(d.id ? { id: d.id } : { t: d.t }); if (libre && panel.open && q.isConnected) { const y = $('.pcue', panel).scrollTop; if (q.value) { q.value = ''; pon(); q.focus({ preventScroll: true }); arriba(); } else { pon(); $('.pcue', panel).focus({ preventScroll: true }); $('.pcue', panel).scrollTop = y; } } return; }
      if ('mas' in d) { const n = tope; tope += 60; pon(); res.querySelectorAll('[data-id]')[n]?.focus({ preventScroll: true }); return; }
      tope = 30; if ('g' in d) { grupo = d.g === '' ? null : +d.g; sub = 0; pon(); arriba(); } else { sub = +d.s; pon(); $(`[data-s="${sub}"]`, res).focus({ preventScroll: true }); }
    };
    $('#fmas', panel).onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); if (!libre) return q.blur(); if (q.value.trim()) { elige({ t: q.value }); if (!q.isConnected) return; q.value = ''; pon(); q.focus({ preventScroll: true }); } else { q.focus(); aviso(vacio); } };
    pon(); arriba(); if (libre) q.focus({ preventScroll: true });
  }
}
