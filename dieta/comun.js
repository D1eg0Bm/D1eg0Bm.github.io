// Piezas compartidas por la app y por la lista que se envía.
import { ALIMENTOS } from './datos/alimentos.js';
import { bocado, barras } from './dibujo.js';
import { FOTOS } from './datos/fotos.js';
import { unir } from './motor.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// La fruta de temporada no tiene precio en la tienda online
export const eur = x => x ? x.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }) : 'Sin precio';
export const minus = s => s[0].toLowerCase() + s.slice(1);
export const SINTIENDA = 'Ahora no está en la tienda online';
export const kilos = (g, l) => g >= 1000 ? `${(g / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} ${l ? 'l' : 'kg'}` : `${g < 10 ? String(+g.toFixed(1)).replace('.', ',') : Math.round(g)} ${l ? 'ml' : 'g'}`;
export function formato(k, p, n) { // «2 envases de 400 g»
  if (p.pz) return `${n} ${n > 1 ? 'piezas' : 'pieza'}`;
  if (k === 'huevo') return `${n > 1 ? n + ' cajas' : '1 caja'} de ${p.uds}`;
  if (!p.t && !(p.uds > 1)) return `${n} ${n > 1 ? 'unidades' : 'unidad'}`;
  const tam = p.uds > 1 && p.un ? `${p.uds} ${p.un}` : kilos(p.t, p.l) + (p.esc ? ' escurridos' : '');
  return `${n} ${n > 1 ? 'envases' : 'envase'} de ${tam}`;
}
export const foto = (p, k, tam = '') => `<span class="foto ${tam}">${k ? bocado(k) : ''}${p?.img ? `<img src="${esc(p.img)}?fit=crop&h=${tam === 'grande' || tam === 'media' ? 600 : 300}&w=${tam === 'grande' || tam === 'media' ? 600 : 300}" alt="" loading="lazy" decoding="async">` : ''}</span>`;
export const cuantoExtra = (x, P, k) => P ? formato(k, P, x.n) : `${x.n} ${x.n > 1 ? 'unidades' : 'unidad'}`;
export const fotoExtra = (P, k) => P ? foto(P, k) : `<span class="foto nota-x">${ico('lista')}</span>`;
// Foto de un plato solo si corresponde a la receta. Si no, sus ingredientes principales tal como se compran.
const BASICOS = ['aove', 'ajo', 'limon', 'caldo', 'soja', 'cebolla', 'tomatetri', 'parmesano', 'leche'];
// Platos con pan o tortitas apoyados por fuera del borde
const ASOMA = new Set(['v2-cowboy', 'v2-green-goddess', 't-pisto', 't-picadillo', 'l-pizza-coliflor', 't-ajoblanco', 'v2-kebab-aplastado', 'k2-huevos-purgatorio']);
export function fotoPlato(r, claves, fi, sizes = '84px', capas = []) {
  const chica = sizes === '84px', pide = `alt="" ${chica ? 'loading="lazy" ' : ''}decoding="async"`;
  if (FOTOS.has(r) && capas) return `<span class="fp${ASOMA.has(r) ? ' asoma' : ''}"><img src="fotos/${r}-480.webp" srcset="fotos/${r}-480.webp 480w, fotos/${r}.webp 1080w" sizes="${sizes}" ${pide}>${capas.map(c => `<img class="capa" src="fotos/capas/${c}.webp" ${pide}>`).join('')}</span>`;
  const ks = [...claves.filter(k => !BASICOS.includes(k)), ...claves.filter(k => BASICOS.includes(k))].slice(0, chica ? 1 : 3);
  return `<span class="fp ing n${ks.length}">${ks.map(k => fi(k, chica ? '' : 'media')).join('')}</span>`;
}
// Si la foto no carga (sin conexión, por ejemplo), queda el dibujo
addEventListener('error', e => { const x = e.target; if (x instanceof HTMLImageElement) x.className === 'capa' ? x.parentNode?.replaceChildren() : x.remove(); }, true); // sin la capa, la foto enseñaría lo que ya no lleva
export function codigo(p) {
  if (!p.ean) return '';
  const interno = /^2/.test(p.ean), b = barras(p.ean);
  return `<div class="codigo">${b}<p class="num">${esc(p.ean)}</p>${interno ? '<p class="nota">Se vende al peso, así que la etiqueta de la tienda puede llevar otro código. Guíate por la foto y el nombre.</p>' : ''}</div>`;
}
export const ICO = {
  hoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  semana: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lista: '<path d="M4 9h16l-1.6 9.2A2 2 0 0 1 16.4 20H7.6a2 2 0 0 1-2-1.8ZM8 9l3-5M16 9l-3-5"/>',
  despensa: '<path d="M7 3.5h10v3H7zM6.5 6.5h11A2 2 0 0 1 19 8.5V18a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18V8.5a2 2 0 0 1 1.5-2ZM5 12h14"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  reloj: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>', fuera: '<path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4H14v16M4 20h16M17 8l3.5 3.5L17 15M20 11.5h-7"/>',
  cambia: '<path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"/>', sigue: '<path d="m9.5 5 7 7-7 7"/>', frio: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>', enviar: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  estrella: '<path d="m12 4 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 4Z"/>',
  corazon: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/>', vuelta: '<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  filas: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>', cartas: '<rect x="5" y="7.5" width="14" height="13" rx="3"/><path d="M8 4h8"/>',
  progreso: '<path d="M4 19.5h16M6.5 16v-4M12 16V6M17.5 16V9"/>', bajar: '<path d="M12 4v11M8 11.5l4 4 4-4M5 19.5h14"/>', candado: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', abierto: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 6.6-1.6"/>',
  atras: '<path d="m14.5 5-7 7 7 7"/>', borrar: '<path d="M5 7h14M10 3.5h4M7 7l1 13h8l1-13"/>'
};
export const abreCatalogo = async () => { const [c, t] = await Promise.all(['catalogo', 'tienda'].map(async f => (await fetch(`datos/${f}.json`)).json())); return unir(c, t); };
export const marca = '<p class="marca"><img src="iconos/icono.svg" alt="" width="32" height="32">MyDiet</p>';
export const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
let tTimer;
const t = document.getElementById('aviso');
// Con un panel modal abierto, solo se puede pulsar lo que está dentro de él: el aviso se muda ahí
function colocaAviso() {
  const casa = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  if (t.parentNode !== casa) casa.append(t);
  if (t.showPopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); }
}
export function aviso(txt, accion, fn, ms = accion ? 15000 : 6000) { // para deshacer hace falta tiempo
  clearTimeout(tTimer);
  t.innerHTML = `<span>${esc(txt)}</span>${accion ? `<button type="button">${esc(accion)}</button>` : ''}`;
  t.style.cssText = ''; colocaAviso(); void t.offsetWidth; t.classList.add('ve');
  const fuera = () => { t.classList.remove('ve'); clearTimeout(tTimer); };
  t.firstElementChild.onclick = fuera; // tocar el texto lo quita
  if (accion) t.querySelector('button').onclick = () => { fuera(); fn(); };
  tTimer = setTimeout(fuera, ms); quitaAviso = fuera;
}
// También se quita deslizándolo hacia abajo: sigue al dedo, y si se suelta a medias vuelve a su sitio
let quitaAviso = () => {}, dedo = null, arrastrado = false;
t.addEventListener('pointerdown', ev => { arrastrado = false; if (t.classList.contains('ve') && ev.isPrimary) dedo = { id: ev.pointerId, y: ev.clientY, d: 0, xs: [[ev.timeStamp, ev.clientY]] }; });
t.addEventListener('pointermove', ev => {
  if (!dedo || ev.pointerId !== dedo.id) return; const d = ev.clientY - dedo.y; if (!arrastrado && Math.abs(d) < 6) return;
  if (!arrastrado) { arrastrado = true; clearTimeout(tTimer); try { t.setPointerCapture(dedo.id); } catch {} t.style.transition = 'none'; }
  dedo.d = d; dedo.xs = [...dedo.xs.slice(-4), [ev.timeStamp, ev.clientY]]; t.style.transform = `translateY(${d > 0 ? d : d * .15}px)`;
});
const suelta = ev => {
  if (!dedo || ev.pointerId !== dedo.id) return; const { d, xs } = dedo, [t0, y0] = xs[0], v = (ev.clientY - y0) / Math.max(1, ev.timeStamp - t0); dedo = null; if (!arrastrado) return;
  t.style.transition = '';
  if (ev.type === 'pointerup' && d > 0 && (d > t.offsetHeight * .4 || v > .3)) { t.style.transform = `translateY(${t.offsetHeight + 60}px)`; quitaAviso(); } else { t.style.transform = ''; tTimer = setTimeout(quitaAviso, 6000); }
};
t.addEventListener('pointerup', suelta); t.addEventListener('pointercancel', suelta);
t.addEventListener('click', ev => { if (arrastrado) { ev.stopPropagation(); ev.preventDefault(); arrastrado = false; } }, true); // soltar sobre «Deshacer» no lo pulsa
// Al volver a pintar se pierde el sitio: esto recuerda qué estaba enfocado y qué desplegables estaban abiertos, y los deja igual
const mismos = (d, x) => [...d.querySelectorAll(x.localName)].filter(y => y.id === x.id && JSON.stringify(y.dataset) === JSON.stringify(x.dataset));
export function sitio(d, x = document.activeElement) {
  if (!x || x === d || !d.contains(x)) return () => false;
  const copia = x.cloneNode(false), i = mismos(d, x).indexOf(x);
  return () => { const xs = mismos(d, copia), y = xs[i] || xs[0]; y?.focus({ preventScroll: true }); return !!y; };
}
export function repinta(d, html) {
  const vuelve = sitio(d), ab = new Set([...d.querySelectorAll('details[open]>summary')].map(x => x.textContent));
  d.innerHTML = html; if (ab.size) for (const x of d.querySelectorAll('details>summary')) if (ab.has(x.textContent)) x.parentNode.open = true;
  vuelve();
}
export const recolocaAviso = () => { if (t.classList.contains('ve')) colocaAviso(); };
export async function compartir(titulo, url) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: titulo, url }); return 'enviado'; } catch (e) { if (e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(url); return 'copiado'; } catch { prompt('Copia este enlace:', url); return ''; }
}
export const aliNombre = k => ALIMENTOS[k].nombre;
