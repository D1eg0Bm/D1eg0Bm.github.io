// La lista que se envía. Solo conoce los productos: ni perfil, ni objetivos, ni menú.
import { leerEnlace, enlace, envases, alimentoDe, gramos } from './motor.js';
import { ALIMENTOS, PASILLOS } from './datos/alimentos.js';
import { marca, esc, formato, foto, codigo, ico, aviso, compartir, minus, cuantoExtra, fotoExtra, abreCatalogo } from './comun.js';
const app = document.getElementById('app'), panel = document.getElementById('panel');
let cat, L, est, clave;
const guarda = () => { try { localStorage.setItem(clave, JSON.stringify(est)); } catch {} };
// Lo que toca comprar de cada cosa, contando lo que no había
function toca(x) {
  const no = est.no[x.k] || []; if (!no.includes(x.id)) return { id: x.id, n: x.n };
  const id = cat.porAlimento[x.k].find(i => !no.includes(i)); if (!id) return null;
  return { id, n: envases(x.n * gramos(cat, x.k, x.id), gramos(cat, x.k, id), x.k) };
}
function pinta() {
  const n = L.items.length + L.extra.length, ya = L.items.filter(x => est.ya[x.k]).length + L.extra.filter((x, i) => est.ya['x' + i]).length, sin = L.items.filter(x => !toca(x)).length;
  app.innerHTML = `<header>${marca}<h1>Lista de la compra</h1></header><div class="cuenta"><span id="cuenta">${ya} de ${n} en el carro</span><div class="progreso" aria-hidden="true"><i style="transform:scaleX(${ya / n})"></i></div></div>
  ${L.extra.length ? `<section class="pasillo"><h2>También hace falta</h2><div class="filas">${L.extra.map((x, i) => { const P = cat.productos[x.id], k = P && alimentoDe(cat, x.id), y = 'x' + i, d = `${fotoExtra(P, k)}<span><b>${esc(x.t)}</b><small>${cuantoExtra(x, P, k)}</small></span>`; return `<div class="item ${est.ya[y] ? 'ya' : ''}"><label class="tic"><input type="checkbox" id="t${y}" data-k="${y}" ${est.ya[y] ? 'checked' : ''}><span>${ico('ok')}</span><span class="oculto">${esc(x.t)} en el carro</span></label>${P ? `<button type="button" class="fila" data-verx="${i}">${d}</button>` : `<label class="fila" for="t${y}">${d}</label>`}</div>`; }).join('')}</div></section>` : ''}
  ${PASILLOS.map((p, i) => { const xs = L.items.filter(x => ALIMENTOS[x.k].pasillo === i); return xs.length ? `<section class="pasillo"><h2>${p}</h2><div class="filas">${xs.map(x => { const t = toca(x), P = t && cat.productos[t.id]; return `<div class="item ${est.ya[x.k] ? 'ya' : ''}"><label class="tic"><input type="checkbox" data-k="${x.k}" ${est.ya[x.k] ? 'checked' : ''} ${t ? '' : 'disabled'}><span>${ico('ok')}</span><span class="oculto">${esc(P?.n || ALIMENTOS[x.k].nombre)} en el carro</span></label><button type="button" class="fila" data-ver="${x.k}">${foto(P, x.k)}<span><b>${esc(P ? P.n : ALIMENTOS[x.k].nombre)}</b><small>${P ? formato(x.k, P, t.n) : 'No había. Sáltatelo'}</small></span></button></div>`; }).join('')}</div></section>` : ''; }).join('')}
  <div class="fijo"><button type="button" class="b ancho" id="fin">${ya + sin >= n ? 'Avisar de que está comprado' : 'He terminado'}</button></div>`;
}
function verExtra(i) {
  const x = L.extra[i], P = cat.productos[x.id], k = alimentoDe(cat, x.id);
  panel.innerHTML = `<div class="pcab"><h2 id="ptit" tabindex="-1">${esc(x.t)}</h2><button type="button" class="redondo" data-x="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></div><div class="pcue" tabindex="0">${foto(P, k, 'grande')}<p style="font-size:22px;font-weight:600;text-align:center">${cuantoExtra(x, P, k)}</p>${codigo(P)}</div><div class="pie"><button type="button" class="b" data-x="coge">En el carro</button></div>`;
  panel.showModal(); document.getElementById('ptit').focus({ preventScroll: true });
  panel.querySelector('[data-x=cerrar]').onclick = () => panel.close();
  panel.querySelector('[data-x=coge]').onclick = () => { est.ya['x' + i] = 1; panel.close(); guarda(); pinta(); };
}
function ver(k) {
  const x = L.items.find(i => i.k === k), t = toca(x), P = t && cat.productos[t.id], hay = (est.no[k] || []).length;
  panel.innerHTML = `<div class="pcab"><h2 id="ptit" tabindex="-1">${esc(P ? P.n : ALIMENTOS[k].nombre)}</h2><button type="button" class="redondo" data-x="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></div><div class="pcue" tabindex="0">${P ? `${hay ? '<p class="nota-b">Esta es la siguiente mejor opción.</p>' : ''}${foto(P, k, 'grande')}<p style="font-size:22px;font-weight:600;text-align:center">${formato(k, P, t.n)}</p>${codigo(P)}` : `<p>No quedan más opciones de ${esc(minus(ALIMENTOS[k].nombre))}. Sáltatelo: el menú se adapta.</p>`}${hay ? '<button type="button" class="b tx" data-x="sihay">Sí que había el primero</button>' : ''}</div>${P ? '<div class="pie"><button type="button" class="b sec" data-x="nohay">No hay</button><button type="button" class="b" data-x="coge">En el carro</button></div>' : ''}`;
  if (!panel.open) { panel.showModal(); document.getElementById('ptit').focus({ preventScroll: true }); }
  const on = (n, f) => { const b = panel.querySelector(`[data-x=${n}]`); if (b) b.onclick = () => { f(); guarda(); pinta(); }; };
  on('cerrar', () => panel.close()); on('coge', () => { est.ya[k] = 1; panel.close(); });
  on('nohay', () => { (est.no[k] ??= []).push(t.id); delete est.ya[k]; setTimeout(() => ver(k)); });
  on('sihay', () => { delete est.no[k]; setTimeout(() => ver(k)); });
}
panel.addEventListener('click', ev => { if (ev.target === panel && ev.clientY < panel.getBoundingClientRect().top) panel.close(); });
app.addEventListener('click', async ev => {
  const v = ev.target.closest('[data-ver]'); if (v) return ver(v.dataset.ver);
  const vx = ev.target.closest('[data-verx]'); if (vx) return verExtra(+vx.dataset.verx);
  if (ev.target.closest('#fin')) {
    const i = L.items.filter(x => est.ya[x.k]).map(x => ({ x, t: toca(x) })).filter(q => q.t).map(({ x, t }) => [x.k, t.id, t.n]);
    const ex = L.extra.filter((x, j) => est.ya['x' + j]);
    if (!i.length && !ex.length) return aviso('Marca antes lo que hayas cogido.');
    const no = L.items.filter(x => !toca(x)).map(x => x.k);
    const r = await compartir('Compra hecha', new URL(`index.html#compra=${enlace(L.f, i, no, ex)}`, location.href).href);
    if (r === 'copiado') aviso('Enlace copiado. Pégalo en un mensaje para avisar');
  }
});
app.addEventListener('change', ev => { const k = ev.target.dataset.k; if (!k) return; if (ev.target.checked) est.ya[k] = 1; else delete est.ya[k]; guarda(); const y = scrollY; pinta(); scrollTo(0, y); app.querySelector(`input[data-k=${k}]`)?.focus({ preventScroll: true }); });
async function abre() {
  const h = location.hash.slice(1); L = leerEnlace(cat, h);
  if (!L?.items.length && !L?.extra.length) { app.innerHTML = '<div class="vacio"><h1>Falta la lista</h1><p>Abre el enlace completo que te han enviado. Si está cortado, pide que te lo manden otra vez.</p></div>'; return; }
  let s = 2166136261; for (const c of h) s = Math.imul(s ^ c.charCodeAt(0), 16777619); clave = 'puchero.lista.' + (s >>> 0).toString(36);
  est = { ya: {}, no: {} };
  try { const g = JSON.parse(localStorage.getItem(clave)); L.extra.forEach((x, i) => { if (g?.ya?.['x' + i]) est.ya['x' + i] = 1; }); for (const x of L.items) { if (g?.ya?.[x.k]) est.ya[x.k] = 1; if (Array.isArray(g?.no?.[x.k])) est.no[x.k] = g.no[x.k].filter(i => typeof i === 'string' && Object.hasOwn(cat.productos, i)); } } catch {}
  pinta();
}
addEventListener('hashchange', abre);
try { cat = await abreCatalogo(); await abre(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
catch (err) { console.error(err); app.innerHTML = '<div class="vacio"><h1>No se ha podido abrir</h1><p>Comprueba la conexión y vuelve a cargar la página.</p></div>'; }
