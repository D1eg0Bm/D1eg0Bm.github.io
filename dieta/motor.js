// Lógica de la app, sin interfaz. Todo lo que decide menús, cantidades, lista y despensa está aquí.
import { ALIMENTOS } from './datos/alimentos.js';
import { RECETAS, POR_ID, ORIGENES } from './datos/recetas.js';
import { cambiables, nombreDe, pasosDe, basicosDe, primos, encaje, racion } from './cambios.js';
import { apetece, deMes } from './estacion.js';
import { objetivos, objetivoDia } from './nutricion.js';

export const MOMENTOS = ['D', 'C', 'M', 'N'];
export const NOMBRE_MOMENTO = { D: 'Desayuno', C: 'Comida', M: 'Merienda', N: 'Cena' };
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const REPARTO = { D: .23, C: .34, M: .14, N: .29 };
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// ——— Fechas (siempre en hora local, como texto AAAA-MM-DD)
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const sumaDias = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
export const lunesDe = s => sumaDias(s, -((fecha(s).getDay() + 6) % 7));

// ——— Objetivos: los números salen de nutricion.js. Aquí se reparten entre las comidas del día
export { objetivos };
const REPARTO_PROT = { D: .2, C: .35, M: .12, N: .33 };
export function objetivoHueco(perfil, dia, m) { const o = objetivoDia(perfil, dia); return { kcal: o.kcal * REPARTO[m], prot: o.prot * REPARTO_PROT[m], hid: o.hid * REPARTO[m], grasa: o.grasa * REPARTO[m] }; }

// ——— Raciones
const racionFruta = k => ALIMENTOS[k].postre || ALIMENTOS[k].ud || 100;
export const nutre = ing => { const t = [0, 0, 0, 0, 0]; for (const [k, g] of Object.entries(ing)) ALIMENTOS[k].n.forEach((v, j) => t[j] += v * g / 100); return t; };
const redondea = (k, g) => {
  const a = ALIMENTOS[k];
  if (a.ud) { const paso = k === 'aguacate' || k === 'limon' ? .5 : 1; return Math.max(paso, Math.round(g / a.ud / paso) * paso) * a.ud; }
  return g >= 100 ? Math.round(g / 10) * 10 : Math.max(g < 5 ? Math.round(g) : 5, Math.round(g / 5) * 5);
};
// Ingredientes de una receta con las sustituciones aplicadas
export function ingredientes(receta, subs = {}) {
  return receta.ing.map(i => {
    const k2 = subs[i.k];
    if (!k2) return { ...i, de: i.k };
    const a = ALIMENTOS[i.k], b = ALIMENTOS[k2];
    const f = i.r === 'p' ? a.n[1] / Math.max(b.n[1], 3) : i.r === 'c' ? a.n[0] / b.n[0] : racion(i.k, k2);
    return { ...i, k: k2, g: i.g * limita(f, .4, 2.5), de: i.k };
  });
}
export function raciones(receta, meta, subs, postre) {
  const ing = ingredientes(receta, subs);
  // Un capricho es un capricho: la misma ración para todos, sin ajustarla a ningún objetivo
  if (receta.cap) { const out = {}; for (const i of ing) out[i.k] = (out[i.k] || 0) + redondea(i.k, i.g); if (postre) out[postre] = (out[postre] || 0) + racionFruta(postre); return out; }
  const ref = ing.reduce((t, i) => t + ALIMENTOS[i.k].n[0] * i.g / 100, 0) + (postre ? ALIMENTOS[postre].n[0] * racionFruta(postre) / 100 : 0);
  const todo = limita(meta.kcal / ref, .65, 1.5); // el plato entero crece o mengua contigo
  for (const i of ing) if (!i.r) i.g *= todo;
  const suma = r => ing.filter(i => i.r === r).reduce((t, i) => [t[0] + ALIMENTOS[i.k].n[0] * i.g / 100, t[1] + ALIMENTOS[i.k].n[1] * i.g / 100], [0, 0]);
  const F = suma(''), P = suma('p'), C = suma('c');
  if (postre) { const a = ALIMENTOS[postre]; F[0] += a.n[0] * racionFruta(postre) / 100; }
  let a = 1, b = 1;
  for (let n = 0; n < 12; n++) {
    if (P[1]) a = limita((meta.prot - F[1] - C[1] * b) / P[1], .8, 1.8);
    if (C[0]) b = limita((meta.kcal - F[0] - P[0] * a) / C[0], .45, 2.3);
  }
  const queda = meta.kcal - F[0] - P[0] * a - C[0] * b; // si el hidrato llega a su tope, cierra la proteína
  if (P[0] && Math.abs(queda) > meta.kcal * .03) a = limita(a + queda / P[0], .55, 1.9);
  const out = {};
  for (const i of ing) out[i.k] = (out[i.k] || 0) + redondea(i.k, i.g * (i.r === 'p' ? a : i.r === 'c' ? b : 1));
  if (postre) out[postre] = (out[postre] || 0) + racionFruta(postre);
  return out;
}

// ——— Productos
export function productoPara(cat, compra, k, faltan) {
  const vetados = compra.nohay[k] || [];
  const lista = cat.porAlimento[k].filter(id => !vetados.includes(id));
  const el = compra.elegidos[k];
  if (el && !vetados.includes(el) && Object.hasOwn(cat.productos, el)) return el;
  if (!lista.length) return null;
  // El mejor manda. Entre los empatados, el envase que menos desperdicia y luego el más barato.
  const mejor = cat.productos[lista[0]];
  const empatados = lista.filter(id => !cat.fuera?.[id] === !cat.fuera?.[lista[0]] && cat.productos[id].nota >= mejor.nota - 1 && cat.productos[id].cg === mejor.cg);
  const coste = id => { const p = cat.productos[id]; return envases(faltan, p.g, k) * p.p; };
  return empatados.sort((x, y) => coste(x) - coste(y))[0];
}
// Si falta menos de un 8 % para no abrir otro envase, se recortan un poco las raciones (salvo piezas enteras)
export const envases = (g, tam, k) => Math.max(1, Math.ceil(g / tam - (k && ALIMENTOS[k].ud ? .01 : .08)));
const perecedero = k => ALIMENTOS[k].vida <= 14;

// ——— Preferencias
// Cada persona tiene sus gustos. Alimentos: 0 no lo como, 1 no me gusta, 2 normal, 3 me gusta, 4 me encanta.
// Platos (notas): menos de 0 es «No», de 0 a 2,5 «Me gusta» y de 2,5 a 3 «Top».
// Lo que alguien no come y los platos con un «No» no entran nunca si esa persona come en casa; un alimento que no le gusta puede salir alguna vez.
export const NIVELES = ['No lo como', 'No me gusta', 'Normal', 'Me gusta', 'Me encanta'];
const PESO_GUSTO = [-9, -1.6, 0, .8, 1.6];
export const gusto = (p, k) => p.gustos[k] ?? 2;
export const noQuiere = (p, id) => (p.notas[id] ?? 0) < 0;
// r.sab: sabores de sus básicos (picante, curry, cilantro…), que también se preguntan
// r.con: lo que lleva dentro un plato preparado. No se pesa ni se puede cambiar, pero cuenta para los gustos
const lleva = r => r.con || [];
export function permitida(p, r, subs = {}) { return ingredientes(r, subs).every(i => gusto(p, i.k) > 0) && r.sab.every(k => gusto(p, subs?.[k] || k) > 0) && lleva(r).every(k => gusto(p, k) > 0) && !noQuiere(p, r.id); }
// La fruta de temporada solo se vende unos meses: fuera de ellos, sus platos no salen
export const enTemporada = (k, lunes) => { const t = ALIMENTOS[k].temp, mes = +lunes.slice(5, 7); return !t || (mes >= t[0] && mes <= t[1]); };
const toca = (r, lunes) => r.ing.every(i => enTemporada(i.k, lunes));
// ——— Acompañantes que se cambian solos: si a alguien de los que comen no le gusta uno, entra otro parecido y el plato se queda.
// Devuelve los cambios { alimento: por cuál }, o null si el plato lleva algo que alguien no come y no se puede cambiar.
// De todo lo que encaja, el mejor: lo que mejor va con ese plato, lo que más gusta a los que comen, lo de la época, lo que ya hay en casa y lo que menos mueve las calorías.
// opc: subs (los que ya hay, no se tocan), dias (los que faltan para comerlo), hay (alimentos que ya se usan o ya están en casa)
const CAMBIOS = new Map();
export const esCapricho = h => !!POR_ID[h?.r]?.cap;
export const cambiosDe = r => { let c = CAMBIOS.get(r.id); if (!c) CAMBIOS.set(r.id, c = cambiables(r)); return c; };
const minimo = (gente, k) => gente.reduce((t, p) => Math.min(t, gusto(p, k)), 4);
export function arreglo(gente, r, lunes, { subs = {}, dias = 0, hay } = {}) {
  const out = { ...subs }, tiene = new Set([...r.ing.map(i => out[i.k] || i.k), ...r.sab.map(k => out[k] || k)]);
  if (lleva(r).some(k => minimo(gente, k) === 0)) return null;
  for (const k of [...r.ing.map(i => i.k), ...r.sab]) {
    const malo = minimo(gente, out[k] || k); if (malo > 1 || (malo === 1 && out[k])) continue;
    let mejor = null, mc = Infinity;
    (cambiosDe(r)[k] || []).forEach((x, i) => {
      if (tiene.has(x) || minimo(gente, x) < 2 || !enTemporada(x, lunes)) return;
      const a = ALIMENTOS[x], c = encaje(r, k, x, i) - .6 * deMes(x, lunes) - 1.4 * gente.reduce((t, p) => t + gusto(p, x) - 2, 0) / gente.length + (primos(k, x) && !gente.every(p => gusto(p, k) > 1 || gusto(p, x) > 2) ? 6 : 0) + (a.vida < dias && !a.cong ? 5 : 0) - (hay?.has(x) ? 1 : 0) + (semillaDe(r.id + x + lunes) >>> 0) % 100 / 160;
      if (c < mc) { mc = c; mejor = x; }
    });
    if (mejor) { tiene.delete(out[k] || k); out[k] = mejor; tiene.add(mejor); } else if (!malo) return null;
  }
  return out;
}
// ¿Pueden comerlo todos, aunque sea cambiando algún acompañante?
export const sirve = (gente, r, lunes, opc) => !gente.some(p => noQuiere(p, r.id)) && !!arreglo(gente, r, lunes, opc);
// Lo que se va a cambiar no cuenta en contra del plato
const cuenta = (p, r, k) => { const g = gusto(p, k); return g < 2 && cambiosDe(r)[k]?.some(x => gusto(p, x) > 1) ? 2 : g; };
// Los desayunos y meriendas nuevos no entran solos en el menú hasta que alguien dice que le gustan
// (los caprichos sí: salen de vez en cuando hasta que se marca que no)
export const porProbar = (p, r) => !!r.o && !r.cap && !((p.notas[r.id] ?? 0) > 0);
// «No me gusta»: el plato está marcado así o lleva como principal algo que no le gusta. Sale como mucho una vez a la semana.
// Algo del plato no le gusta, aunque sea un ingrediente secundario
export const molesta = (p, r) => noQuiere(p, r.id) || r.ing.some(i => cuenta(p, r, i.k) === 1) || r.sab.some(k => cuenta(p, r, k) === 1) || lleva(r).some(k => gusto(p, k) === 1);
export const disgusta = (p, r) => noQuiere(p, r.id) || r.ing.some(i => i.r && cuenta(p, r, i.k) === 1);
export const preferencia = (p, r) => deAlimentos(p, r) + (p.notas[r.id] ?? 0) * 1.5;
function deAlimentos(p, r) {
  let t = 0, n = 0;
  for (const i of r.ing) { const w = i.r ? 2 : i.g >= 50 ? 1 : .3; t += w * PESO_GUSTO[cuenta(p, r, i.k)]; n += w; }
  for (const k of r.sab) t += .5 * PESO_GUSTO[cuenta(p, r, k)];
  for (const k of lleva(r)) t += .5 * PESO_GUSTO[gusto(p, k)];
  return t / n * 3.4;
}
// En familia puntúa más el plato que gusta a todos que el que le encanta a uno solo. Es una preferencia: si no hay ninguno así, no se fuerza
const legusta = (p, r) => preferencia(p, r) > .3;
// (si ese día solo come uno, cuenta menos: ya puntúa su propio gusto)
const encomun = (cuantos, total) => total > 1 ? 5 * (cuantos / total) ** 2 : 2.5 * cuantos;
// Y cada vez que se repite lo mismo en la semana suma menos, para que no salga siempre lo mismo
const REPITE = [1, .8, .4];
const GRASO = 200, AFINA = .05; // y la grasa y los hidratos: con grasas bajas se piden platos con menos grasa; con grasas altas, con menos hidratos. Hasta ese margen no cuenta, que lo corrigen las cantidades
const CASA = 120; // y que el desayuno y la merienda completen los hidratos y la grasa que dejan la comida y la cena
const PROTE = 200; // cuánto pesa que la comida y la cena de un día sumen la proteína justa
// Variedad: cuánto cuesta repetir un plato según hace cuántas semanas salió (la última, la penúltima…). Si a alguien le encanta, la mitad
const HACE = [30, 14, 7, 4, 2, 1];
// En comidas y cenas un plato no sale dos veces en la misma semana, sea Top o no. Solo si no queda ningún otro que se pueda comer
const OTRAVEZ = 60;
// Lo marcado ayuda a los primeros de la semana y luego ya no suma: sale de todo, con una preferencia pequeña
const MARCA = { 2: [2.6, 2.2, 1.4, .5], 1: [1.5, 1.2, .8, .4] };
// Cada semana se elige entre una parte del recetario, sacada a suertes: así va saliendo todo. Lo marcado tiene algo más de suerte
const SORTEO = 150, SUERTE = [1, 1.6, 2.6];
const EPOCA = 2; // cuánto pesa que un plato apetezca en esa época del año: inclina, no manda
const grupos = Object.fromEntries(RECETAS.map(r => {
  const s = new Set(r.ing.filter(i => i.g >= 40).map(i => ALIMENTOS[i.k].g));
  return [r.id, { pescado: s.has('azul') || s.has('blanco') || s.has('conserva') ? 1 : 0, azul: s.has('azul') || r.ing.some(i => i.k === 'sardinillas') ? 1 : 0, legumbre: s.has('legumbre') || r.tag === 'legumbre' ? 1 : 0, roja: s.has('roja') ? 1 : 0, huevo: r.ing.some(i => i.k === 'huevo' && i.r === 'p') ? 1 : 0 }];
}));

function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const semillaDe = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

// Coste de una asignación de platos [{r, dia, m, est, quien, aus}]. Menos es mejor.
// quien: los que comen en casa; aus: los que no. Cuenta el gusto medio de los que comen y, si alguien falta,
// se aprovecha para algo que a los demás les gusta y a él no.
export function coste(e, cat, asig, ctx) {
  let c = 0;
  const veces = {}, dias = {}, nec = {}, prota = {}, t = { pescado: 0, azul: 0, legumbre: 0, roja: 0, huevo: 0, prep: 0 };
  const delDia = {}, malos = {}, vistos = {}, prote = {}, gras = {}, hidr = {}, golosos = new Set(asig.filter(x => x.r.cap).flatMap(x => x.quien.map(id => x.dia + id))), marcas = {};
  for (const { r, dia, m, est, quien, aus } of asig) {
    let g = 0, si = 0;
    for (const id of quien) { g += ctx.pref[id][r.id]; if (ctx.gusta[id].has(r.id)) si++; if (ctx.malo[id].has(r.id)) malos[id] = (malos[id] || 0) + 1; }
    g /= quien.length; c -= g + EPOCA * ctx.epoca[r.id];
    if (si && quien.length + (aus?.length || 0) > 1) { const k = ctx.prota[r.id], v = vistos[k] = (vistos[k] || 0) + 1; c -= encomun(si, quien.length) * (REPITE[v - 1] || 0); }
    if (aus?.length && g >= 0) for (const id of aus) c -= Math.min(2.5, .5 * Math.max(0, -ctx.pref[id][r.id]));
    // En familia, lo que a alguien no le gusta (aunque sea un ingrediente secundario) se deja para cuando come fuera
    if ((quien.length > 1 || aus?.length) && quien.some(id => ctx.molesta[id].has(r.id))) c += 9;
    for (const i of r.ing) if (i.r === 'p') { const q = dia + i.k; if (delDia[q]) c += 8; delDia[q] = 1; } // no la misma proteína a mediodía y por la noche
    if (est && !r.estilo.includes(est)) c += 40;
    if (!est) {
      if (ctx.modo === 'disfrutar') c -= r.estilo.includes('D') || r.estilo.includes('E') ? 2.2 : 0;
      else c += (dia > 4 && ctx.modo === 'normal' && (r.estilo.includes('D') || r.estilo.includes('E')) ? -1.5 : 0) + (ctx.modo === 'barata' ? .06 : .035) * Math.max(0, r.min - (dia > 4 ? 50 : 25));
    }
    c += ctx.previos?.get(r.id) || 0;
    for (const id of quien) { const k = ctx.marca[id][r.id]; if (k > 0) { const q = id + k, n = marcas[q] = (marcas[q] || 0) + 1; c -= (MARCA[k][n - 1] || 0) / quien.length; } }
    veces[r.id] = (veces[r.id] || 0) + 1;
    (dias[r.id] ??= []).push(dia);
    for (const k in t) if (k !== 'prep') t[k] += grupos[r.id][k];
    if (r.prep) t.prep++;
    for (const id of quien) { const rac = ctx.rac[id][r.id]; for (const k in rac) nec[k] = (nec[k] || 0) + rac[k]; if (!r.cap) { (prote[dia + id] ??= []).push(ctx.prote[id][r.id]); (gras[dia + id] ??= []).push(ctx.gras[id][r.id]); (hidr[dia + id] ??= []).push(ctx.hidr[id][r.id]); } }
    for (const i of ctx.ings?.[r.id] || r.ing) {
      const a = ALIMENTOS[i.k], pasan = dia - ctx.inicio;
      if (i.r === 'p') prota[i.k] = (prota[i.k] || 0) + 1;
      if (a.vida < pasan && !(ctx.stock?.[i.k] >= i.g)) c += a.cong ? (a.pasillo === 2 ? 2.5 : .8) : 14;
    }
  }
  for (const id in veces) {
    const v = veces[id];
    if (v > 1) c += OTRAVEZ * (v - 1);
    const d = dias[id].sort((a, b) => a - b);
    for (let i = 1; i < d.length; i++) c += d[i] === d[i - 1] ? 45 : d[i] - d[i - 1] === 1 ? 3 : 0;
  }
  const f = asig.length / 14;
  c += 7 * Math.max(0, 3 * f - t.pescado) + 9 * Math.max(0, 1.6 * f - t.azul) + 4.5 * Math.max(0, 4 * f - t.legumbre);
  c += 6 * Math.max(0, t.roja - 2 * f - .5) + 4 * Math.max(0, t.huevo - 3) + (ctx.quierePrep ? 0 : 3.5 * t.prep) + 8 * Math.max(0, t.prep - 2);
  for (const k in prota) c += 5 * Math.max(0, prota[k] - (k === 'pollo' ? 4 : k === 'atun' ? 2 : 3));
  // Comida y cena que juntas den la proteína del día, para no tener que recortar ni inflar raciones
  let d2 = 0; for (const q in prote) { const x = prote[q].reduce((a, b) => a + b, 0) / prote[q].length - 1; d2 += golosos.has(q) ? 2 * Math.max(0, .3 - x) ** 2 : (x > 0 ? Math.max(0, x - .08) : x) ** 2; } // el día del capricho, el otro plato con más proteína
  for (const id in ctx.prote) { const xs = [5, 6].map(d => d + id).filter(q => prote[q]?.length === 2).map(q => (prote[q][0] + prote[q][1]) / 2 - 1); if (xs.length) d2 += 2 * Math.max(0, .15 - Math.max(...xs)) ** 2; } // y un día del fin de semana con algo más, para el dulce
  let d3 = 0; for (const x of [gras, hidr]) for (const q in x) d3 += Math.max(0, Math.abs(x[q].reduce((a, b) => a + b, 0) / x[q].length - 1) - AFINA) ** 2;
  c += (PROTE * d2 + GRASO * d3) / ((asig[0]?.quien.length + (asig[0]?.aus?.length || 0)) || 1);
  for (const id in malos) c += 5 * Math.max(0, malos[id] - 1); // lo que a alguien no le gusta, como mucho una vez a la semana
  let euros = 0, caja = 0;
  for (const k in nec) {
    const p = cat.productos[cat.porAlimento[k]?.[0]]; if (!p) continue;
    const falta = nec[k] - (ctx.stock?.[k] || 0);
    if (ctx.stock?.[k] && perecedero(k)) c -= 2.5;
    if (falta <= 0) continue;
    const n = envases(falta, p.g, k), sobra = n * p.g - falta;
    euros += perecedero(k) ? n * p.p : falta / p.g * p.p; caja += n * p.p;
    if (perecedero(k) && sobra / (n * p.g) > .15) c += (sobra / p.g) * p.p * ([1, 2].includes(ALIMENTOS[k].pasillo) ? 2.2 : ALIMENTOS[k].cong ? .6 : 1.3);
  }
  if (ctx.tope) { ctx.caja = caja; c += .12 * caja + 3 * Math.max(0, caja - ctx.tope); } // con tope de gasto: envases enteros, que es lo que se paga
  return c + euros * { barata: 1.8, normal: .06, disfrutar: 0 }[ctx.modo];
}

// Cantidades de una ración media de cada plato, para calcular envases y sobras al planificar
const racionesMedias = (perfil, subs) => { const o = objetivos(perfil), m = { kcal: o.kcal * .315, prot: o.prot * .34 }; return Object.fromEntries(RECETAS.filter(r => r.m.includes('C') || r.m.includes('N')).map(r => [r.id, raciones(r, m, subs[r.id])])); };
// Calorías y macros de una persona en un día: lo que come en casa, lo que le toca y cada comida por separado
export function macros(e, sem, q, dia) {
  q = deEntonces(q, sumaDias(sem.lunes, dia));
  const comidas = MOMENTOS.map(m => { const h = huecoDe(sem, dia, m, q.id), x = h?.r && !h.fuera ? reparto(e, h, m, q.id).find(z => z.p.id === q.id) : null; return { m, h, n: x && nutre(x.ing) }; });
  const meta = metaDia(e, sem, q, dia), x = compensa(sem, q)[dia];
  if (x.cap) { let c = { kcal: 0, prot: 0, hid: 0, grasa: 0 }; for (const y of comidas) if (y.n && esCapricho(y.h)) { const o = objetivoHueco(q.perfil, dia, y.m); for (const k in c) c[k] += o[k]; } c = mueve(c, x.quita + x.sube); for (const k in c) meta[k] += c[k]; }
  return { comidas, meta, total: comidas.reduce((t, c) => c.n ? t.map((v, i) => v + c.n[i]) : t, [0, 0, 0, 0, 0]) };
}
// Lo principal del plato que más gusta en casa: es lo que se cuenta como repetido
const estrella = (ps, r) => { let k = r.id, m = -1; for (const i of r.ing) if (i.r) { const g = ps.reduce((t, p) => t + gusto(p, i.k), 0) + (i.r === 'p' ? .5 : 0); if (g > m) { m = g; k = i.k; } } return k; };
// Lo que depende solo de los gustos y los perfiles se guarda: cambia poco y se usa en cada cálculo
let fijo = { clave: '' };
const contexto = (e, extra) => {
  const clave = extra.lunes + JSON.stringify(e.personas.map(({ id, gustos, notas, perfil: { pesos, ...p } }) => [id, gustos, notas, p]));
  if (fijo.clave !== clave) fijo = { clave, ...delosGustos(e, extra) };
  return { ...extra, ...fijo, stock: stockTotal(e) };
};
const delosGustos = (e, extra) => {
  const ps = e.personas, subs = Object.fromEntries(RECETAS.map(r => [r.id, arreglo(ps, r, extra.lunes) || {}]));
  const rac = Object.fromEntries(ps.map(p => [p.id, racionesMedias(p.perfil, subs)]));
  const prote = Object.fromEntries(ps.map(p => { const meta = objetivos(p.perfil).prot * .34; return [p.id, Object.fromEntries(Object.entries(rac[p.id]).map(([id, ing]) => [id, nutre(ing)[1] / meta]))]; }));
  const gras = Object.fromEntries(ps.map(p => { const meta = objetivos(p.perfil).grasa * .315; return [p.id, Object.fromEntries(Object.entries(rac[p.id]).map(([id, ing]) => [id, nutre(ing)[3] / meta]))]; }));
  const hidr = Object.fromEntries(ps.map(p => { const meta = objetivos(p.perfil).hid * .315; return [p.id, Object.fromEntries(Object.entries(rac[p.id]).map(([id, ing]) => [id, nutre(ing)[2] / meta]))]; }));
  // Al cuadrar el día, los platos con mucha proteína llevan menos: se cuenta ya así para no comprar de más
  for (const p of ps) for (const r of RECETAS) { const x = prote[p.id][r.id], q = rac[p.id][r.id]; if (x > 1.05) for (const i of ingredientes(r, subs[r.id])) if (i.r === 'p' && q[i.k]) q[i.k] *= Math.max(.6, 1 / x); }
  return { prota: Object.fromEntries(RECETAS.map(r => [r.id, estrella(ps, r)])), epoca: Object.fromEntries(RECETAS.map(r => [r.id, apetece(r, extra.lunes)])), gusta: Object.fromEntries(ps.map(p => [p.id, new Set(RECETAS.filter(r => legusta(p, r)).map(r => r.id))])), ings: Object.fromEntries(RECETAS.map(r => [r.id, ingredientes(r, subs[r.id])])), malo: Object.fromEntries(ps.map(p => [p.id, new Set(RECETAS.filter(r => disgusta(p, r)).map(r => r.id))])), molesta: Object.fromEntries(ps.map(p => [p.id, new Set(RECETAS.filter(r => molesta(p, r)).map(r => r.id))])), rac, prote, gras, hidr, pref: Object.fromEntries(ps.map(p => [p.id, Object.fromEntries(RECETAS.map(r => [r.id, deAlimentos(p, r) + Math.min(0, p.notas[r.id] ?? 0) * 1.5]))])), marca: Object.fromEntries(ps.map(p => [p.id, Object.fromEntries(RECETAS.map(r => [r.id, marcaDe(p, r.id)]))])) };
};
// Lo que ya se ha comido estas semanas, también en los días pasados de esta, y cuánto pesa no repetirlo
const previosDe = (e, lunes, inicio = 0) => {
  const t = new Map();
  HACE.forEach((c, i) => { for (const d of e.semanas[sumaDias(lunes, -7 * (i + 1))]?.dias || []) for (const m of ['C', 'N']) { const r = d[m].r; if (r && !d[m].fuera && !t.has(r)) t.set(r, c); } });
  for (const d of e.semanas[sumaDias(lunes, 7)]?.dias || []) for (const m of ['C', 'N']) if (d[m].r && !d[m].fuera) t.set(d[m].r, HACE[0]);
  (e.semanas[lunes]?.dias || []).forEach((d, i) => { for (const m of ['C', 'N']) if (d[m].r && !d[m].fuera && (d[m].hecho || i < inicio)) t.set(d[m].r, OTRAVEZ); });
  return t;
};
// Lo que se paga por tener g gramos más
const paga = (cat, k, g) => { const p = g > 0 && cat.productos[cat.porAlimento[k]?.[0]]; return p ? envases(g, p.g, k) * p.p : 0; };
const precio = (cat, r) => r.ing.reduce((t, i) => { const p = cat.productos[cat.porAlimento[i.k][0]]; return t + p.p * i.g / p.g; }, 0);
// ——— Familia: cada persona con su perfil, sus gustos y cuándo suele comer fuera
// Comida y cena se comparten (un plato, una ración para cada uno). Desayuno y merienda son de cada uno.
export const compartido = m => m === 'C' || m === 'N';
export const idNueva = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join(''); };
export const nuevaPersona = (nombre = '', perfil = null) => ({ id: idNueva(), nombre, perfil, gustos: {}, notas: {}, fuera: {} });
// Cuando alguien cambia de objetivo o de datos, los días de antes se siguen midiendo con lo que tenía entonces.
// hist: [{ f: el día del cambio, p: el perfil que valía hasta la víspera }]
export const deEntonces = (q, f) => { let x = null; for (const y of q.hist || []) if (y.f > f && (!x || y.f < x.f)) x = y; return x ? { ...q, perfil: x.p } : q; };
export const personaDe = (e, id) => e.personas.find(p => p.id === id);
export function hueco(r = null, est = '') { return { r, est, fuera: false, no: {}, hecho: 0, subs: {}, postre: null, por: {}, base: {}, ing: {} }; }
export const huecoDe = (sem, dia, m, p) => compartido(m) ? sem.dias[dia][m] : sem.dias[dia][m][p];
// Todos los huecos de la semana: comida y cena una vez, desayuno y merienda uno por persona
export const todos = sem => sem.dias.flatMap((d, dia) => MOMENTOS.flatMap(m => compartido(m) ? [{ h: d[m], dia, m, p: null }] : Object.entries(d[m]).map(([p, h]) => ({ h, dia, m, p }))));
// Quién come en un hueco
export const comen = (e, h, m, p) => h.fuera ? [] : compartido(m) ? e.personas.filter(q => !h.no?.[q.id]) : e.personas.filter(q => q.id === p);
const sitio = (e, h, dia, m, p) => { const quien = comen(e, h, m, p).map(q => q.id); return { dia, m, est: h.est, quien, aus: compartido(m) ? e.personas.map(q => q.id).filter(id => !quien.includes(id)) : [] }; };
export const stockTotal = e => { const t = {}; for (const l of e.stock) t[l.k] = (t[l.k] || 0) + l.g; return t; };
// Lo que ya tienen pedido las otras semanas. Manda la que va antes; una sin comprar no le quita nada a otra ya comprada.
// Con «todas», también cuenta lo que se ha comprado para una semana posterior: eso no está libre
const reserva = (e, sem, todas) => { const t = {}; for (const s of Object.values(e.semanas)) { if (s.lunes === sem?.lunes) continue; const antes = sem && s.lunes < sem.lunes, si = antes ? s.compra.veces > 0 || !sem.compra.veces : s.compra.veces > 0 && (todas || !sem?.compra.veces); if (si) for (const [k, g] of Object.entries(necesidades(s))) t[k] = (t[k] || 0) + g; } return t; };
const stockPara = (e, sem) => { const st = stockTotal(e), t = reserva(e, sem), malo = pasado(e, sem); for (const k in t) if (st[k]) st[k] = Math.max(0, st[k] - t[k]); for (const k in malo) st[k] = Math.max(0, Math.min(st[k], malo[k].bien)); return st; };
// Lo que hay en casa pero ya estará pasado el día que toca usarlo no cuenta para una semana sin comprar: { alimento: { bien: lo que sí llega a tiempo } }
const aguantaHasta = l => l.cong ? '9' : sumaDias(l.cad, Math.max(1, Math.round(ALIMENTOS[l.k].vida * .15))); // la fecha es prudente: una zanahoria no se tira por dos días
function pasado(e, sem) {
  const out = {}; if (sem.compra.veces) return out;
  const fin = sumaDias(sem.lunes, 6), dudosos = new Set(e.stock.filter(l => aguantaHasta(l) < fin).map(l => l.k)); if (!dudosos.size) return out;
  const usos = [...Object.values(e.semanas).filter(s => s.lunes < sem.lunes), sem].flatMap(s => activos(s).map(x => ({ f: sumaDias(s.lunes, x.dia), ing: x.h.ing, mio: s === sem }))).sort((a, b) => alfa(a.f, b.f)), primero = sumaDias(sem.lunes, sem.inicio + 2);
  for (const k of dudosos) {
    const lotes = e.stock.filter(l => l.k === k).map(l => ({ g: l.g, hasta: aguantaHasta(l) })).sort((a, b) => alfa(a.hasta, b.hasta)), mios = usos.filter(x => x.ing[k]); let bien = 0;
    for (const u of mios) { let g = u.ing[k]; for (const l of lotes) { if (g <= 0) break; if (l.hasta < u.f) continue; const q = Math.min(l.g, g); l.g -= q; g -= q; if (u.mio) bien += q; } }
    // Lo que sobra y aún aguanta al empezar la semana (o antes de que haya platos puestos) también vale
    if (!mios.some(x => x.mio)) bien += lotes.reduce((t, l) => t + (l.hasta >= primero ? l.g : 0), 0);
    else if (lotes.every(l => l.g < 1 || l.hasta >= fin)) bien = Infinity;
    out[k] = { bien };
  }
  return out;
}
const sumaIng = xs => { const t = {}; for (const x of xs) for (const k in x) t[k] = (t[k] || 0) + x[k]; return t; };
// Lo que le toca a cada uno de lo que se cocina. Si al comprar se redondea al envase, se reparte igual.
export function reparto(e, h, m, p) {
  return comen(e, h, m, p).filter(q => h.por?.[q.id]).map(q => {
    const ing = {}; let mio = 0, todo = 0;
    for (const [k, g] of Object.entries(h.por[q.id])) { const f = h.base[k] ? (h.ing[k] ?? h.base[k]) / h.base[k] : 1; ing[k] = g * f; const kc = ALIMENTOS[k].n[0] * g / 100; mio += kc; }
    for (const [k, g] of Object.entries(h.base)) todo += ALIMENTOS[k].n[0] * g / 100;
    return { p: q, ing, parte: todo ? mio / todo : 1 };
  });
}

// Crea la semana. opc: {modo, inicio, no: {'0C': {id: 1}} (quién no come en casa), fuera: {'0C': 1} (nadie), estilo: {'3N': 'E'}, quierePrep, vuelta}
// Con tope (euros), si el menú de siempre se pasa se rehace mirando cada vez más el precio, hasta que la lista entra. Las raciones se cuadran igual.
// Si con estos gustos no se puede, devuelve lo más barato que sale.
export function planificar(e, cat, lunes, opc = {}) {
  const tope = opc.tope || 0; if (!tope) return crea(e, cat, lunes, opc);
  const max = tope - gastoExtra(e, cat), total = s => gasto(e, cat, s), info = {};
  let s = crea(e, cat, lunes, opc, { info }), t = total(s), mejor = null, barato = [t, s], L = max - (t - info.caja);
  const apunta = () => { if (t <= max && (!mejor || t > mejor[0])) mejor = [t, s]; if (t < barato[0]) barato = [t, s]; };
  apunta();
  let suelo = false; // ya se ha probado lo más barato posible
  for (let n = 0; n < 5 && !(mejor && mejor[0] > max * .88) && !(mejor && n > 3); n++) {
    if (t > max) { t = abarata(e, cat, s, max, 6); apunta(); if (t <= max) break; } // otra marca casi igual de buena, antes de tocar los platos
    if (suelo && !mejor) break;
    if (n) L += t > max ? (max - t) * 1.1 : (max - t) * .7;
    suelo = !mejor && (n > 3 || (n > 0 && t > max * 1.25)); // queda muy lejos: directo a lo más barato
    s = crea(e, cat, lunes, opc, { info, tope: suelo ? 1 : Math.max(1, L), peso: suelo ? 9 : [.6, 1.2, 2.5, 5, 9][n] }); t = total(s); apunta();
  }
  for (let v = 1; v < 4 && !mejor && barato[0] < max * 1.12; v++) { // se queda cerca: otras combinaciones
    s = crea(e, cat, lunes, { ...opc, vuelta: (opc.vuelta || 0) + 1000 * v }, { info, tope: 1, peso: 9 }); s.vuelta = opc.vuelta || 0; t = abarata(e, cat, s, max, 6); apunta();
  }
  if (!mejor) { [t, s] = barato; t = abarata(e, cat, s, max, 25); mejor = [t, s]; }
  mejor[1].tope = tope; return mejor[1];
}
// Lo que cuesta la lista de una semana, y lo añadido a mano
export const gasto = (e, cat, sem) => lista(e, cat, sem).reduce((t, x) => t + x.coste, 0);
export const gastoExtra = (e, cat) => e.extra.reduce((t, x) => t + (cat.productos[x.id]?.p || 0) * x.n, 0);
// Cambia productos por otros más baratos del mismo alimento que pierdan como mucho «baja» puntos de nota, empezando por donde más se ahorra, y solo los que hagan falta
function abarata(e, cat, sem, max, baja) {
  for (let v = 0; v < 3; v++) {
    let t = gasto(e, cat, sem); if (t <= max) return t;
    const xs = lista(e, cat, sem).filter(x => x.id && !sem.compra.elegidos[x.k]).map(x => {
      const P = cat.productos, ids = cat.porAlimento[x.k].filter(id => !cat.fuera?.[id] && P[id].nota >= P[x.id].nota - baja && !(sem.compra.nohay[x.k] || []).includes(id));
      const [c, id] = ids.map(id => [envases(x.falta, gramos(cat, x.k, id), x.k) * P[id].p, id]).sort((a, b) => a[0] - b[0])[0] || [x.coste]; return { k: x.k, id, ahorra: x.coste - c };
    }).filter(x => x.ahorra > .05).sort((a, b) => b.ahorra - a.ahorra || alfa(a.k, b.k));
    if (!xs.length) return t;
    for (const x of xs) { if (t <= max) break; sem.compra.elegidos[x.k] = x.id; t -= x.ahorra; }
    ajustar(e, cat, sem);
  }
  return gasto(e, cat, sem);
}
// presu: { tope: lo que pueden costar comidas y cenas, peso: cuánto pesa el precio en lo demás, info: devuelve lo calculado }
function crea(e, cat, lunes, opc, presu = {}) {
  const inicio = opc.inicio || 0, modo = opc.modo || 'normal', ps = e.personas, ids = ps.map(p => p.id);
  if (!ps.length) throw new Error('sin-personas');
  const rnd = azar(semillaDe(lunes) + (opc.vuelta || 0) * 7919);
  const ctx = contexto(e, { lunes, modo, inicio, quierePrep: !!opc.quierePrep, previos: previosDe(e, lunes, inicio) });
  const sem = { lunes, inicio, modo, quierePrep: !!opc.quierePrep, vuelta: opc.vuelta || 0, dias: [], compra: { elegidos: {}, nohay: {}, marcados: {}, veces: 0 } }, peso = presu.peso || 0;
  if (presu.tope) { ctx.tope = presu.tope; ctx.stock = stockPara(e, sem); }
  for (let i = 0; i < 7; i++) {
    const d = {};
    for (const m of MOMENTOS) {
      if (compartido(m)) { const h = hueco(null, opc.estilo?.[i + m] || ''); for (const id of ids) if (opc.no?.[i + m]?.[id]) h.no[id] = 1; h.fuera = i < inicio || !!opc.fuera?.[i + m] || ids.every(id => h.no[id]); d[m] = h; }
      else d[m] = Object.fromEntries(ids.map(id => { const h = hueco(); h.fuera = i < inicio || !!opc.fuera?.[i + m]; return [id, h]; }));
    }
    sem.dias.push(d);
  }
  // Platos que pueden comer todos los que están, cambiando si hace falta algún acompañante
  const pools = new Map();
  const poolDe = (m, quien, est) => {
    const k = m + est + quien.join(','); if (pools.has(k)) return pools.get(k);
    const gente = quien.map(id => personaDe(e, id)), xs = RECETAS.filter(r => !r.cap && r.m.includes(m) && toca(r, lunes) && sirve(gente, r, lunes)); let pool = xs;
    if (xs.length > SORTEO && !presu.tope) {
      const cae = r => rnd() ** (1 / (gente.reduce((t, p) => t + SUERTE[marcaDe(p, r.id)], 0) / gente.length)) - (ctx.previos.get(r.id) >= HACE[0] ? 1 : 0);
      const suertes = xs.map(r => [r, cae(r)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); pool = suertes.slice(0, SORTEO);
      const falta = f => { const n = pool.filter(f).length; if (n < 12) pool.push(...suertes.slice(SORTEO).filter(f).slice(0, 12 - n)); }; // que haya donde elegir de lo que pide la semana
      falta(r => grupos[r.id].legumbre); falta(r => grupos[r.id].azul); falta(r => grupos[r.id].pescado); if (est) falta(r => r.estilo.includes(est)); if (opc.quierePrep) falta(r => r.prep);
    }
    pool.set = new Set(pool.map(r => r.id)); pools.set(k, pool); return pool;
  };
  const libres = [];
  sem.dias.forEach((d, dia) => ['C', 'N'].forEach(m => { if (!d[m].fuera) libres.push(sitio(e, d[m], dia, m, null)); }));
  const hoyToca = capricho(e, cat, lunes, libres, rnd, inicio, peso);
  for (const l of libres) { l.pool = l === hoyToca?.l ? Object.assign([hoyToca.r], { set: new Set([hoyToca.r.id]) }) : poolDe(l.m, l.quien, l.est); if (!l.pool.length) throw new Error('sin-platos'); }
  const media = libres.length ? libres.reduce((t, l) => t + l.pool.length, 0) / libres.length : 45;
  const N = Math.round(1100 * limita(media / 45, 1, 2.2)); // más platos, más intentos
  let mejor = null, mejorC = Infinity;
  for (let intento = 0; intento < 3 && libres.length; intento++) {
    const asig = libres.map(l => ({ ...l, r: l.pool[rnd() * l.pool.length | 0] }));
    let c = coste(e, cat, asig, ctx);
    for (let n = 0; n < N; n++) {
      const i = rnd() * asig.length | 0, T = 6 * (1 - n / N) ** 2 + .01;
      if (rnd() < .25) { // intercambia dos días
        const j = rnd() * asig.length | 0;
        if (!asig[j].pool.set.has(asig[i].r.id) || !asig[i].pool.set.has(asig[j].r.id)) continue;
        [asig[i].r, asig[j].r] = [asig[j].r, asig[i].r];
        const c2 = coste(e, cat, asig, ctx);
        if (c2 < c || rnd() < Math.exp((c - c2) / T)) c = c2; else [asig[i].r, asig[j].r] = [asig[j].r, asig[i].r];
      } else {
        const antes = asig[i].r; asig[i].r = asig[i].pool[rnd() * asig[i].pool.length | 0];
        const c2 = coste(e, cat, asig, ctx);
        if (c2 < c || rnd() < Math.exp((c - c2) / T)) c = c2; else asig[i].r = antes;
      }
      if (c < mejorC) { mejorC = c; mejor = asig.map(a => ({ ...a })); }
    }
  }
  const hay = new Set((mejor || []).flatMap(a => a.r.ing.map(i => i.k)));
  for (const a of mejor || []) {
    const h = sem.dias[a.dia][a.m]; h.r = a.r.id; h.subs = arreglo(a.quien.map(id => personaDe(e, id)), a.r, lunes, { dias: a.dia - inicio, hay });
    for (const k in h.subs) hay.add(h.subs[k]);
  }
  // Desayunos y meriendas: cada uno los suyos, dos de cada, repetidos
  const nec = {}; if (presu.info) { for (const a of mejor || []) for (const id of a.quien) for (const [k, g] of Object.entries(ctx.rac[id][a.r.id])) nec[k] = (nec[k] || 0) + g; const st = ctx.stock; presu.info.caja = Object.entries(nec).reduce((t, [k, g]) => t + paga(cat, k, g - (st[k] || 0)), 0); }
  for (const p of ps) suyos(e, cat, sem, p, rnd, 0, peso && { nec, peso, st: ctx.stock });
  dulces(e, sem, ps, rnd, 0, peso && (r => precio(cat, r) * peso));
  // Fruta de postre en la comida: la que más gusta en casa. Se la pone cada uno al que le gusta.
  // Las seis de siempre, las de verano y otoño en sus meses, y además cualquier otra que se haya marcado como que gusta. Mejor si es su época
  const media2 = k => ps.reduce((t, p) => t + gusto(p, k), 0) / ps.length;
  const frutas = Object.keys(ALIMENTOS).filter(k => ALIMENTOS[k].postre && enTemporada(k, lunes) && ps.some(p => gusto(p, k) > 0) && (DE_SIEMPRE.includes(k) || (DE_SU_EPOCA.includes(k) && deMes(k, lunes) > 0 && media2(k) >= 2) || media2(k) > 2)).map(k => [k, media2(k) + rnd() + .6 * deMes(k, lunes) - (peso ? peso * 2 * paga(cat, k, racionFruta(k)) * racionFruta(k) / cat.productos[cat.porAlimento[k][0]].g : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2);
  if (frutas.length) sem.dias.forEach((d, i) => { if (!d.C.fuera && !esCapricho(d.C)) d.C.postre = (i % 2 && frutas[1] && ALIMENTOS[frutas[1]].vida >= i - inicio) ? frutas[1] : frutas.find(k => ALIMENTOS[k].vida >= i - inicio) || null; });
  racionar(e, sem);
  ajustar(e, cat, sem);
  return sem;
}

const DE_SU_EPOCA = ['sandia', 'melon', 'melocoton', 'uva', 'fresa', 'caqui'];
const DE_SIEMPRE = ['mandarina', 'manzana', 'naranja', 'kiwi', 'pera', 'platano'];
const TOP = 3; // en desayunos y meriendas, un plato Top sale el triple que uno de «Me gusta»
function suyos(e, cat, sem, p, rnd, desde = 0, caja = null) {
  const { modo, inicio } = sem;
  for (const m of ['D', 'M']) {
    const xs = RECETAS.filter(r => !r.cap && r.m.includes(m) && toca(r, sem.lunes) && sirve([p], r, sem.lunes)), ya = xs.filter(r => !porProbar(p, r)), pool = ya.length >= 2 ? ya : xs;
    if (!pool.length) throw new Error('sin-platos');
    const dias = [0, 1, 2, 3, 4, 5, 6].filter(i => i >= desde && !sem.dias[i][m][p.id].fuera && !sem.dias[i][m][p.id].hecho); let best = null, bc = Infinity;
    const mitad = Math.ceil(dias.length / 2);
    // Que no se vaya de proteína: con el doble de la que toca hay que recortar la comida y la cena; con la mitad, no se llega
    // Y que encaje con lo que ya hay esos días: si la comida y la cena van cargadas de grasa, un desayuno con más hidratos
    const o = objetivos(p.perfil), TD = [0, o.prot, o.hid, o.grasa], dev = (h, g, dia) => { const x = nutre(h), y = objetivoHueco(p.perfil, dia, g); return [0, x[1] - y.prot, x[2] - y.hid, x[3] - y.grasa].map((v, j) => j ? v / TD[j] : 0); };
    const debe = dias.map(dia => { const t = [0, 0, 0, 0]; for (const g of MOMENTOS) { if (g === m) continue; const h = huecoDe(sem, dia, g, p.id); if (!h?.r || h.fuera || h.no?.[p.id] || esCapricho(h)) continue; dev(raciones(POR_ID[h.r], objetivoHueco(p.perfil, dia, g), h.subs || {}), g, dia).forEach((v, j) => t[j] += v); } return t; });
    const suyo = new Map(pool.map(r => [r, dev(raciones(r, objetivoHueco(p.perfil, dias[0] || 0, m), {}), m, dias[0] || 0)])), encaja = (r, n) => suyo.get(r).reduce((t, v, j) => t + (j > 1 ? (v + debe[n][j]) ** 2 : 0), 0);
    const meta = objetivoHueco(p.perfil, dias[0] || 0, m), pasa = new Map(pool.map(r => { const x = nutre(raciones(r, meta, {}))[1] / meta.prot - 1; return [r, x > 0 ? Math.max(0, x - .15) ** 2 : x * x * 2.5]; }));
    // Lo marcado va por turnos: a cada mitad de la semana le toca un Top o un «Me gusta», y mejor el que hace más que no sale
    const top = pool.filter(r => marcaDe(p, r.id) === 2), bien = pool.filter(r => marcaDe(p, r.id) === 1), toca1 = () => !top.length ? bien : !bien.length ? top : rnd() * (TOP * top.length + bien.length) < TOP * top.length ? top : bien;
    let px = pool, py = pool; if (top.length + bien.length) { px = toca1(); py = toca1(); if (px === py && px.length === 1) py = px === top && bien.length ? bien : px === bien && top.length ? top : pool; }
    const turno = new Map([...top, ...bien].map(r => [r, [7, 5, 3].reduce((t, n, i) => t + (e.semanas[sumaDias(sem.lunes, -7 * (i + 1))]?.dias.some(d => d[m][p.id]?.r === r.id) ? n : 0), 0)]));
    const rac = caja && new Map(pool.map(r => [r, Object.entries(raciones(r, meta, {}))])), suma = (x, y) => { const t = {}; for (const [r, n] of [[x, mitad], [y, dias.length - mitad]]) for (const [k, g] of rac.get(r)) t[k] = (t[k] || 0) + g * n; return t; };
    for (const x of px) for (const y of py) {
      if (x === y && pool.length > 1) continue;
      let c = rnd() * 2.5 + (turno.get(x) || 0) + (turno.get(y) || 0);
      dias.forEach((dia, n) => { const r = n < mitad ? x : y; c -= preferencia(p, r) * .6 + apetece(r, sem.lunes) * .35 - pasa.get(r) * 2.4 - CASA * encaja(r, n); if (modo === 'barata') c += precio(cat, r) * 2.5; for (const i of r.ing) { const a = ALIMENTOS[i.k]; if (a.vida < dia - inicio) c += a.cong ? .5 : 6; } });
      if (caja) { const t = suma(x, y); for (const k in t) { const ya = (caja.nec[k] || 0) - (caja.st[k] || 0); c += caja.peso * (paga(cat, k, ya + t[k]) - paga(cat, k, ya)); } }
      if (c < bc) { bc = c; best = [x, y]; }
    }
    if (caja && best) for (const [k, g] of Object.entries(suma(...best))) caja.nec[k] = (caja.nec[k] || 0) + g;
    dias.forEach((dia, n) => { const r = n < mitad ? best[0] : best[1]; Object.assign(sem.dias[dia][m][p.id], { r: r.id, subs: arreglo([p], r, sem.lunes) }); });
  }
}
// ——— Caprichos: uno salado a la semana, el fin de semana, y un dulce de merienda para cada uno. No se repiten en un mes
const deAntes = (e, lunes, semanas) => { const s = new Set(); for (let i = 1; i <= semanas; i++) { const w = e.semanas[sumaDias(lunes, -7 * i)]; if (w) for (const { h } of todos(w)) if (h.r) s.add(h.r); } for (const { h } of todos(e.semanas[sumaDias(lunes, 7)] || { dias: [] })) if (h.r) s.add(h.r); for (const { h } of todos(e.semanas[lunes] || { dias: [] })) if (h.r && h.hecho) s.add(h.r); return s; };
const antojo = (gente, r, lunes) => gente.reduce((t, p) => t + preferencia(p, r), 0) / gente.length + (gente.length > 1 ? encomun(gente.filter(p => legusta(p, r)).length, gente.length) : 0) + EPOCA * apetece(r, lunes);
const pasa = (gente, r, lunes) => r.cap && toca(r, lunes) && sirve(gente, r, lunes) && !gente.some(p => molesta(p, r));
// Mejor la cena del viernes o del sábado, y con más gente en casa. Si ese hueco ya tiene un estilo pedido, se respeta
const aguanta = (r, dias) => r.ing.every(i => ALIMENTOS[i.k].vida >= dias || ALIMENTOS[i.k].cong || !i.r);
// Carne o pescado fresco que se compraría de más solo por ese capricho (de 0 a 1)
const deMas = (cat, r, n) => Math.max(0, ...r.ing.filter(i => [1, 2].includes(ALIMENTOS[i.k].pasillo)).map(i => { const g = cat.productos[cat.porAlimento[i.k][0]].g, q = i.g * n, t = envases(q, g, i.k) * g; return Math.max(0, 1 - q / t); }));
const dePizza = r => !!r?.cap && /pizza|rosca/i.test(r.nombre);
// Van rotando para que salgan todos: cada semana tienen ventaja unos cuantos, y menos los que han salido hace poco. Y no hay pizza dos semanas seguidas
const TURNO = new Map([false, true].flatMap(dulce => { const xs = RECETAS.filter(r => r.cap && (r.m === 'M') === dulce).sort((a, b) => semillaDe(a.id) - semillaDe(b.id) || alfa(a.id, b.id)); return xs.map((r, i) => [r.id, [i, xs.length]]); }));
const leToca = (r, lunes) => { const [i, n] = TURNO.get(r.id), d = (Math.round(Date.parse(lunes) / 6048e5) % n - i + n) % n; return Math.min(d, n - d) <= 6 ? 3 : 0; };
function capricho(e, cat, lunes, libres, rnd, inicio, peso = 0) {
  if (e.semanas[lunes]?.dias.some((d, i) => ['C', 'N'].some(m => esCapricho(d[m]) && !d[m].fuera && (d[m].hecho || i < inicio)))) return null; // ya se ha comido el de esta semana
  const ls = libres.filter(l => l.dia > 3 && !(l.dia === 4 && l.m === 'C')).map(l => ({ l, n: l.quien.length * 3 + (l.est ? -20 : 0) + (l.m === 'N' && l.dia < 6 ? 1.5 : 0) + rnd() })).sort((a, b) => b.n - a.n), antes = deAntes(e, lunes, 4), vistos = deAntes(e, lunes, 8), hay = enCasa(e), ayer = [...deAntes(e, lunes, 1)].some(id => dePizza(POR_ID[id]));
  for (const { l } of ls) {
    const gente = l.quien.map(id => personaDe(e, id));
    const r = RECETAS.filter(r => r.m.includes(l.m) && pasa(gente, r, lunes) && !antes.has(r.id) && aguanta(r, l.dia - inicio) && (!l.est || r.estilo.includes(l.est))).map(r => [r, antojo(gente, r, lunes) + rnd() * 3 - 3 * deMas(cat, r, gente.length) - (peso ? precio(cat, r) * peso : 0) + leToca(r, lunes) - (vistos.has(r.id) ? 3 : 0) - (dePizza(r) && ayer ? 2 : 0) + (r.ing.some(i => ALIMENTOS[i.k].g === 'preparado' && hay.has(i.k)) ? 1.5 : 0)]).sort((a, b) => b[1] - a[1])[0];
    if (r) return { l, r: r[0] };
  }
  return null;
}
// El mismo dulce para todos los que puedan, para no abrir varios; quien no pueda, otro
function dulces(e, sem, gente, rnd, desde = 0, cuesta = null) {
  const antes = deAntes(e, sem.lunes, 3), vistos = deAntes(e, sem.lunes, 8), hay = enCasa(e), libre = (p, d) => { const h = d >= desde && sem.dias[d].M[p.id]; return h && h.r && !h.fuera && !h.hecho; };
  // Mejor un día sin el capricho salado y con más proteína en la comida y la cena, que es lo que menos se puede compensar
  const magro = d => { const t = [0, 0]; let c = 0; for (const m of ['C', 'N']) { const h = sem.dias[d][m]; if (!h.r || h.fuera) continue; if (esCapricho(h)) c = 1; const x = nutre(Object.fromEntries(ingredientes(POR_ID[h.r], h.subs).map(i => [i.k, i.g]))); t[0] += x[0]; t[1] += x[1]; } return (t[0] ? 4 * t[1] / t[0] : 0) - c; };
  const dia = [...[5, 6].map(d => [d, magro(d) + rnd() * .04]).sort((a, b) => b[1] - a[1]).map(x => x[0]), 4].find(d => gente.some(p => libre(p, d))); if (dia === undefined) return;
  const xs = RECETAS.filter(r => r.m === 'M' && r.cap && !antes.has(r.id)).map(r => { const si = gente.filter(p => pasa([p], r, sem.lunes)); return { r, si, n: (cuesta ? -cuesta(r) : 0) + si.length * 3 + (si.length ? antojo(si, r, sem.lunes) : 0) + rnd() * 3 + leToca(r, sem.lunes) - (vistos.has(r.id) ? 3 : 0) + (r.ing.some(i => ['helado', 'churro', 'bolleria', 'dulce'].includes(ALIMENTOS[i.k].g) && hay.has(i.k)) ? 1.5 : 0) }; }).sort((a, b) => b.n - a.n);
  for (const p of gente) {
    if (e.semanas[sem.lunes]?.dias.some((d, i) => esCapricho(d.M[p.id]) && !d.M[p.id].fuera && (d.M[p.id].hecho || i < sem.inicio))) continue;
    const d = libre(p, dia) ? dia : [11 - dia, 4, 5, 6].find(q => q > 3 && q < 7 && libre(p, q)), x = xs.find(x => x.si.includes(p)); if (d === undefined || !x) continue;
    Object.assign(sem.dias[d].M[p.id], { r: x.r.id, subs: arreglo([p], x.r, sem.lunes) });
  }
}
// Alguien nuevo en casa: sus desayunos y meriendas, y su ración en lo que queda de semana (según cuándo suele comer fuera)
export function sumarPersona(e, cat, sem, p, desde = 0) {
  sem.dias.forEach((d, i) => {
    for (const m of ['D', 'M']) { const h = hueco(); h.fuera = i < Math.max(desde, sem.inicio); d[m][p.id] = h; }
    for (const m of ['C', 'N']) { const h = d[m]; if (i < desde || h.hecho) h.no[p.id] = 1; else if (p.fuera?.[i + m]) h.no[p.id] = 1; else delete h.no[p.id]; }
  });
  suyos(e, cat, sem, p, azar(semillaDe(sem.lunes) + 31), desde);
  // El dulce de la semana, el mismo que los demás si le va
  const golosos = sem.dias.flatMap((d, i) => i < desde ? [] : Object.entries(d.M).filter(([q, h]) => q !== p.id && h.r && POR_ID[h.r].cap && !h.fuera && !h.hecho && pasa([p], POR_ID[h.r], sem.lunes)).map(([, h]) => [i, h.r]))[0];
  if (golosos && !sem.dias[golosos[0]].M[p.id].fuera) Object.assign(sem.dias[golosos[0]].M[p.id], { r: golosos[1], subs: arreglo([p], POR_ID[golosos[1]], sem.lunes) });
  sem.dias.forEach((d, i) => { if (i >= desde) for (const m of MOMENTOS) { const h = huecoDe(sem, i, m, p.id); if (h.r && !h.fuera && !h.hecho) racionaHueco(e, sem, h, i, m, p.id); } });
  // Un acompañante que no le gusta se cambia por otro (si ya está comprado, solo lo que no come)
  sem.dias.forEach((d, i) => { if (i >= desde) for (const m of ['C', 'N']) { const h = d[m]; if (h.r && !h.fuera && !h.hecho && !h.no[p.id] && (!sem.compra.veces || !permitida(p, POR_ID[h.r], h.subs))) reparar(e, sem, h, i, m); } });
  // Lo que no come, fuera: se cambia ese plato por otro que puedan comer todos (con lo que haya en casa, si ya está comprado)
  sem.dias.forEach((d, i) => { if (i >= desde) for (const m of ['C', 'N']) { const h = d[m]; if (!h.r || h.fuera || h.hecho || h.no[p.id] || permitida(p, POR_ID[h.r], h.subs)) continue; const a = relevo(e, cat, sem, i, m, h.est); if (a) cambiar(e, cat, sem, i, m, a.r.id, h.est); else h.no[p.id] = 1; } });
  if (!sem.compra.veces) ajustar(e, cat, sem, desde);
}
// Alguien deja la casa: fuera de los menús que quedan
export function quitarPersona(e, cat, sem, id, desde = 0) {
  sem.dias.forEach((d, i) => {
    for (const m of ['D', 'M']) delete d[m][id];
    for (const m of ['C', 'N']) { const h = d[m]; if (h.hecho || i < desde) continue; delete h.no[id]; delete h.por[id]; if (h.r && !h.fuera) { if (comen(e, h, m).length) racionaHueco(e, sem, h, i, m); else h.fuera = true; } }
  });
  if (!sem.compra.veces) ajustar(e, cat, sem, desde);
}

// ——— Cambios a la vez desde dos móviles
// La huella resume para qué platos, personas y perfiles se calcularon las cantidades. Si llega una semana mezclada de dos cambios
// simultáneos, la huella no coincide y se recalcula: como el cálculo es el mismo en todos los móviles, todos llegan al mismo resultado.
// El primer carácter es la versión del cálculo. Una semana de una versión anterior se recalcula; una de una versión posterior no se toca,
// para que un móvil sin actualizar y otro actualizado no estén rehaciéndosela el uno al otro.
const VERSION = 6;
export function huella(e, sem) {
  const orden = o => Object.entries(o || {}).sort((a, b) => alfa(a[0], b[0])), gente = [...e.personas].sort((a, b) => alfa(a.id, b.id));
  return VERSION + (semillaDe(JSON.stringify([
    gente.map(({ id, perfil: p }) => p.simple ? [id, p.simple, p.sexo, p.edad, p.dieta || '', (p.entrenos || []).join(''), ...(p.prot ? [p.prot] : [])] : [id, p.sexo, p.edad, p.altura, p.peso, p.objetivo, p.actividad, (p.entrenos || []).join(''), p.ritmo || '', p.dieta || '', p.tipo || '', p.minutos || 0, p.grasa || 0, p.gasto?.k || 0, ...(p.pct || p.meta || p.prog || p.mio || p.prot || p.suelo || p.rep ? [p.pct || 0, p.meta?.kg || 0, p.prog || '', p.mio?.kcal || 0, p.mio?.prot || 0, p.mio?.grasa || 0, p.prot || '', p.suelo || '', (p.rep || []).join()] : [])]),
    todos(sem).filter(x => !x.h.hecho).map(({ h, dia, m, p }) => [dia, m, p, h.r, h.fuera ? 1 : 0, h.postre, orden(h.subs), Object.keys(h.no || {}).filter(id => personaDe(e, id)).sort()]).sort((a, b) => alfa(a.join(), b.join())),
    orden(sem.compra.elegidos)
  ])) >>> 0).toString(36);
}
// Una semana sin comprar calculada con las reglas de una versión anterior: se vuelve a calcular con las de ahora
export const anticuada = sem => !(sem.calc && +sem.calc[0] >= VERSION) && !sem.compra.veces;
export const mezclada = (e, sem) => !!sem.calc && +sem.calc[0] === VERSION && (sem.huella !== 'x' || sem.calc !== huella(e, sem));
// Las versiones antiguas usan el campo huella: con una x no recalculan nada, y si han tocado la semana ponen la suya y aquí se nota
export function sella(e, sem) { sem.calc = huella(e, sem); sem.huella = 'x'; }
// Lo que se cocina tiene que ser la suma de lo que le toca a cada uno
export function suma(e, h, m, p) {
  const gente = comen(e, h, m, p).map(q => q.id), t = sumaIng(Object.values(h.por)), ks = new Set([...Object.keys(t), ...Object.keys(h.base), ...Object.keys(h.ing)]);
  return gente.length === Object.keys(h.por).length && gente.every(id => h.por[id]) && [...ks].every(k => h.ing[k] > 0 && Math.abs((t[k] || 0) - (h.base[k] || 0)) < .5);
}
export function recomponer(e, cat, sem, desde = 0) {
  const quedan = () => activos(sem).filter(x => x.dia >= desde);
  if (!sem.compra.veces) for (const { h, dia, m, p } of quedan()) if (compartido(m) && !comen(e, h, m).every(q => permitida(q, POR_ID[h.r], h.subs)) && !reparar(e, sem, h, dia, m)) { const a = relevo(e, cat, sem, dia, m, h.est); if (a) { h.r = a.r.id; h.subs = a.subs; } }
  if (!sem.compra.veces) return ajustar(e, cat, sem, desde);
  for (const { h, dia, m, p } of quedan()) if (!suma(e, h, m, p)) racionaHueco(e, sem, h, dia, m, p);
}

// Vuelve a mirar los acompañantes de un hueco según quién come. Devuelve si el plato les sirve
function reparar(e, sem, h, dia, m, p) {
  const gente = comen(e, h, m, p), r = POR_ID[h.r], subs = arreglo(gente, r, sem.lunes, { subs: h.subs, dias: dia - sem.inicio, hay: enCasa(e) });
  if (!subs || !sirve(gente, r, sem.lunes, { subs })) return false;
  h.subs = subs; racionaHueco(e, sem, h, dia, m, p); return true;
}
const enCasa = e => new Set(e.stock.map(l => l.k));
// ——— Cuadrar el día: las cantidades de todo lo que come una persona ese día se mueven a la vez hasta dar con su energía, su proteína, sus hidratos y su grasa
const MENOS = .5, MAS = 1.8; // cuánto puede menguar o crecer cada ingrediente sin que el plato deje de ser el plato
const graso = k => { const n = ALIMENTOS[k].n; return n[0] > 150 && 9 * n[3] > .7 * n[0] && ALIMENTOS[k].pasillo !== 1; }; // aceite, frutos secos, aguacate…: es lo que más margen tiene, y con lo que se ajusta la grasa
// Hidratos y grasa: con qué margen no penalizan, cuánto cuesta cada desvío, y hasta dónde pueden menguar o crecer los que los dan
const LIBRE = .02, DESVIO = .03, GRASA_MIN = .1, GRASA_MAX = 2.5, HID_MIN = .35, HID_MAX = 2.3, SUELTO = 2;
const TOPE = 1.4, SUELO = .78; // cuánto puede cambiar lo fresco para gastar el envase entero
const origen = new WeakMap(); // la ración de partida de cada uno, antes de cuadrar: marca cuánto se puede mover
const pasoDe = (k, g) => ALIMENTOS[k].ud ? ALIMENTOS[k].ud * (k === 'aguacate' || k === 'limon' ? .5 : 1) : g > 100 ? 10 : g > 5 ? 5 : 1;
// ——— Compensar los caprichos. El capricho sale entero, pero cuenta: lo que pasa de lo que tocaba en ese hueco se quita del resto del día
// y, si no cabe ahí, un poco de los demás días de la semana. El objetivo de proteína no baja: se recortan los hidratos y la grasa.
const ALIGERA = .3, REPARTE = .06; // cuánto puede bajar, como mucho, lo demás de ese día y lo de los otros días
// Para una persona, cada día: kcal que toca comer en casa (sin caprichos), kcal que se quitan de ahí, cuánto sube el tope de ese día y lo que no cabe en ningún sitio
export function compensa(sem, q) {
  const ds = sem.dias.map((_, dia) => { const x = { casa: 0, quita: 0, sube: 0, sobra: 0, cap: 0 }; let pasa = 0; for (const m of MOMENTOS) { const h = huecoDe(sem, dia, m, q.id); if (!h?.r || h.fuera || h.no?.[q.id]) continue; const o = objetivoHueco(q.perfil, dia, m).kcal; if (esCapricho(h)) { x.cap++; pasa += nutre(raciones(POR_ID[h.r], null, h.subs))[0] - o; } else x.casa += o; } x.sube = Math.max(0, pasa); return x; });
  for (const x of ds) if (x.sube) { x.quita = Math.min(x.sube, x.casa * ALIGERA); x.sube -= x.quita; }
  const otros = ds.filter((x, i) => !x.cap && x.casa && i >= sem.inicio), hay = otros.reduce((t, x) => t + x.casa, 0), pide = ds.reduce((t, x) => t + x.sube, 0);
  if (pide > 0) { const da = Math.min(pide, hay * REPARTE); for (const x of otros) x.quita = da * x.casa / hay; for (const x of ds) if (x.sube) { x.sobra = x.sube * (1 - da / pide); x.sube -= x.sobra; } }
  return ds;
}
// Quita (o pone) energía de un objetivo, repartida entre los hidratos y la grasa
const mueve = (o, kcal) => { const hg = 4 * o.hid + 9 * o.grasa, f = hg ? Math.max(.2, 1 + kcal / hg) : 1; return { kcal: o.kcal + kcal, prot: o.prot, hid: o.hid * f, grasa: o.grasa * f }; };
// Lo que toca en un hueco esa semana, ya compensado
export function metaHueco(sem, q, dia, m) { const o = objetivoHueco(q.perfil, dia, m), x = compensa(sem, q)[dia]; return x.quita ? mueve(o, -x.quita * o.kcal / x.casa) : o; }
// Lo que toca en casa ese día, sin contar los caprichos: es lo que se cuadra
export function metaDia(e, sem, q, dia) {
  const t = { kcal: 0, prot: 0, hid: 0, grasa: 0 };
  for (const m of MOMENTOS) { const h = huecoDe(sem, dia, m, q.id); if (h?.r && !h.fuera && !esCapricho(h) && h.por?.[q.id]) { const o = objetivoHueco(q.perfil, dia, m); for (const k in t) t[k] += o[k]; } }
  const x = compensa(sem, q)[dia]; return x.quita && t.kcal ? mueve(t, -x.quita * t.kcal / x.casa) : t;
}
// El tope de un día entero: el de siempre, más lo que ceden otros días a su capricho o menos lo que cede él
export function topeDia(sem, q, dia) { const o = objetivoDia(q.perfil, dia), x = sem && compensa(sem, q)[dia], k = x ? x.cap ? x.sube : -x.quita : 0; return { ...(k ? mueve(o, k) : o), cede: x && !x.cap ? x.quita : 0, sube: x ? x.sube : 0, sobra: x ? x.sobra : 0 }; }
// quietos: alimentos cuya cantidad ya está decidida (por el envase). hay: lo que queda libre en casa, si ya está comprado
function cuadraDia(e, sem, q, dia, { quietos = new Set(), hay = null, baja = false } = {}) {
  const meta = metaDia(e, sem, q, dia), t = [0, 0, 0, 0, 0], vs = []; if (!meta.kcal) return;
  const suma = (k, g) => ALIMENTOS[k].n.forEach((v, j) => t[j] += v * g / 100);
  for (const m of MOMENTOS) {
    const h = huecoDe(sem, dia, m, q.id), por = h?.r && !h.fuera && !esCapricho(h) && h.por?.[q.id]; if (!por) continue; // un capricho no se recorta: se aligera lo demás
    const fija = h.hecho, rol = Object.fromEntries(ingredientes(POR_ID[h.r], h.subs).map(i => [i.k, i.r]));
    for (const k in por) {
      const f = fija && h.base[k] ? (h.ing[k] ?? h.base[k]) / h.base[k] : 1; suma(k, por[k] * f);
      if (fija || quietos.has(k) || !(k in rol) || k === 'limon' || ALIMENTOS[k].n[0] * por[k] < 1500) continue; // lo que apenas aporta no se toca, ni el limón, que es para dar sabor
      const fruta = k === h.postre ? racionFruta(k) : 0, g = por[k] - fruta, g0 = (origen.get(por)?.[k] ?? por[k]) - fruta; if (g <= 0 || g0 <= 0) continue;
      vs.push({ por, k, g0, g, fruta, n: ALIMENTOS[k].n, s: SUELTO * (graso(k) ? .6 : rol[k] ? .5 : .3), min: Math.max(Math.min(g0, 5), g0 * (graso(k) ? GRASA_MIN : rol[k] === 'c' ? HID_MIN : MENOS)), max: baja ? g : Math.min(ALIMENTOS[k].ud ? Math.max(g0 * 1.5, Math.min(g0 + ALIMENTOS[k].ud, g0 * 2)) : g0 * (graso(k) ? GRASA_MAX : rol[k] === 'c' ? HID_MAX : MAS), hay ? Math.max(g, g + (hay[k] || 0)) : Infinity) });
    }
  }
  // La energía es un tope: pasarse cuesta mucho más que quedarse un poco corto. La proteína es un mínimo. La grasa y los hidratos, un margen alrededor de su objetivo
  const pasa = (x, libre, s) => (Math.max(0, Math.abs(x - 1) - libre) / s) ** 2;
  const fallo = (K, P, H, G) => { const k = K / meta.kcal - .99; return (k / (k > 0 ? .005 : .015)) ** 2 + (Math.max(0, 1 - P / meta.prot) / .02) ** 2 + (Math.max(0, P / meta.prot - 1.03) / .025) ** 2 + pasa(H / meta.hid, LIBRE, DESVIO) + pasa(G / meta.grasa, LIBRE, DESVIO); };
  const lejos = (v, g) => (Math.log(g / v.g0) / v.s) ** 2;
  if (baja && t[0] < meta.kcal * 1.015) return;
  let c = fallo(...t);
  const mas = {}; // lo que ya se ha cogido de casa: si dos platos del día llevan lo mismo, no lo gastan los dos
  const movs = v => { const xs = [], paso = pasoDe(v.k, v.g); for (const n of [-3, -1, 1, 3]) { const g = Math.round((v.g + n * paso) / paso) * paso, x = (g - v.g) / 100; if (g >= Math.max(v.min, 1) && g <= v.max && x && !(hay && x > 0 && (mas[v.k] || 0) + g - v.g > (hay[v.k] || 0))) xs.push({ v, g, x, l: lejos(v, g) - lejos(v, v.g) }); } return xs; };
  for (let vez = 0; vez < 90; vez++) {
    let mejor = null, d = -.01; const ms = vs.flatMap(movs);
    for (const a of ms) { const n = a.v.n, e = fallo(t[0] + n[0] * a.x, t[1] + n[1] * a.x, t[2] + n[2] * a.x, t[3] + n[3] * a.x) - c + a.l; if (e < d) { d = e; mejor = [a]; } }
    // De uno en uno se atasca: para cambiar grasa por hidratos sin tocar la energía hay que mover dos a la vez
    if (!mejor || d > -.15) for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) { const a = ms[i], b = ms[j], n = a.v.n, o = b.v.n; if (a.v === b.v || (hay && a.v.k === b.v.k && a.x > 0 && b.x > 0)) continue; const e = fallo(t[0] + n[0] * a.x + o[0] * b.x, t[1] + n[1] * a.x + o[1] * b.x, t[2] + n[2] * a.x + o[2] * b.x, t[3] + n[3] * a.x + o[3] * b.x) - c + a.l + b.l; if (e < d) { d = e; mejor = [a, b]; } }
    if (!mejor) break;
    for (const { v, g } of mejor) { suma(v.k, g - v.g); mas[v.k] = (mas[v.k] || 0) + g - v.g; v.g = g; v.por[v.k] = g + v.fruta; } c = fallo(...t);
  }
}
const totales = h => { h.base = sumaIng(Object.values(h.por)); h.ing = { ...h.base }; };
function racionaHueco(e, sem, h, dia, m, p) {
  const r = POR_ID[h.r]; h.por = {};
  for (const q of comen(e, h, m, p)) h.por[q.id] = raciones(r, metaHueco(sem, q, dia, m), h.subs, h.postre && gusto(q, h.postre) > 0 ? h.postre : null);
  for (const por of Object.values(h.por)) origen.set(por, { ...por });
  totales(h);
  if (sem.compra.veces) recuadra(e, sem, dia); // sin comprar, la semana entera se cuadra en «ajustar»
}
// Con la compra hecha: lo que queda por comer ese día se cuadra otra vez, sin gastar lo de los demás días
const real = h => { for (const por of Object.values(h.por)) for (const k in por) if (h.base[k]) por[k] *= (h.ing[k] ?? h.base[k]) / h.base[k]; totales(h); };
function recuadra(e, sem, dia) {
  const del = activos(sem).filter(x => x.dia === dia), pide = q => { const t = {}; for (const m of MOMENTOS) { const h = huecoDe(sem, dia, m, q.id); if (h?.r && !h.fuera && !h.hecho && h.por?.[q.id]) for (const [k, g] of Object.entries(h.por[q.id])) t[k] = (t[k] || 0) + g; } return t; };
  for (const x of del) real(x.h);
  const st = stockTotal(e), nec = necesidades(sem), otras = reserva(e, sem, true), hay = {}; for (const k in st) hay[k] = st[k] - (nec[k] || 0) - (otras[k] || 0);
  for (const q of e.personas) { const a = pide(q); cuadraDia(e, sem, q, dia, { hay }); const b = pide(q); for (const k in b) hay[k] = (hay[k] || 0) + (a[k] || 0) - b[k]; }
  for (const x of del) totales(x.h);
}
export function racionar(e, sem, soloDia, soloM, soloP) {
  for (const { h, dia, m, p } of todos(sem)) {
    if (!h.r || h.hecho || (soloDia !== undefined && (dia !== soloDia || (soloM && m !== soloM) || (soloP != null && p !== soloP)))) continue;
    racionaHueco(e, sem, h, dia, m, p);
  }
}
export const activos = sem => todos(sem).filter(x => x.h.r && !x.h.fuera && !x.h.hecho);
export function necesidades(sem, campo = 'ing', salvo) { const t = {}; for (const { h } of activos(sem)) if (h !== salvo) for (const [k, g] of Object.entries(h[campo])) t[k] = (t[k] || 0) + g; return t; }

// Pone las cantidades de la semana sin comprar: la ración de cada uno, el día cuadrado, los envases aprovechados y el día vuelto a cuadrar con lo que no va por envase.
export function ajustar(e, cat, sem, desde = 0) {
  for (let i = desde; i < 7; i++) racionar(e, sem, i);
  const dias = op => { for (let i = desde; i < 7; i++) for (const q of e.personas) cuadraDia(e, sem, q, i, op); for (const x of activos(sem)) totales(x.h); };
  const quietos = new Set(Object.keys(ALIMENTOS).filter(k => perecedero(k) && !ALIMENTOS[k].ud));
  const aEnvases = () => { envasar(e, cat, sem); for (const { h } of activos(sem)) { for (const k in h.base) if (h.ing[k] !== h.base[k]) quietos.add(k); real(h); } };
  dias();
  for (let n = 0; n < 2; n++) { aEnvases(); dias({ quietos }); }
  aEnvases(); // si un bote se queda corto por unos gramos, se reparten entre todos los platos y no le faltan al último
  for (const { h } of activos(sem)) real(h);
  dias({ baja: true }); // si por gastar un envase alguien se pasa de calorías, come menos y lo que sobra queda en casa
}
// Reparte cada envase entre los platos que lo usan: si compras 1 kg de pollo, se gasta 1 kg.
function envasar(e, cat, sem) {
  const nec = necesidades(sem, 'base'), st = stockPara(e, sem);
  for (const k in nec) {
    if (ALIMENTOS[k].ud) continue;
    const falta = nec[k] - (st[k] || 0);
    if (falta <= nec[k] * .02) continue;
    const id = productoPara(cat, sem.compra, k, falta); if (!id) continue;
    const tam = gramos(cat, k, id), n = envases(falta, tam, k);
    let total = n * tam + (st[k] || 0);
    const menos = (n - 1) * tam + (st[k] || 0);
    if (perecedero(k) && n > 1 && total / nec[k] > 1.12 && menos / nec[k] >= SUELO) total = menos;
    const f = total / nec[k];
    if (f < (perecedero(k) ? SUELO : .87) || f > (perecedero(k) ? TOPE : 1)) continue;
    const usan = activos(sem).filter(x => x.h.base[k]);
    // Se redondea sobre lo acumulado: así la suma es justo el envase y ningún plato se queda sin nada
    const paso = usan.some(({ h }) => h.base[k] * f < 25) ? 1 : 5; let va = 0, dado = 0;
    usan.forEach(({ h }, i) => { va += h.base[k] * f; const hasta = i === usan.length - 1 ? total : Math.round(va / paso) * paso; h.ing[k] = hasta - dado; dado = hasta; });
  }
}

// La lista es siempre lo que falta para el menú: necesidades menos lo que hay en casa.
export function lista(e, cat, sem) {
  const nec = necesidades(sem), st = stockPara(e, sem), out = [];
  for (const k in nec) {
    if (sem.compra.omitidos?.[k]) continue;
    const falta = nec[k] - (st[k] || 0);
    if (falta <= Math.max(3, nec[k] * (sem.compra.veces ? .1 : .04))) continue; // ya comprado, unos gramos de menos no son un viaje
    const id = productoPara(cat, sem.compra, k, falta);
    if (!id) { out.push({ k, falta, id: null, n: 0, coste: 0, sobra: 0 }); continue; }
    const tam = gramos(cat, k, id), n = envases(falta, tam, k);
    out.push({ k, falta, id, n, coste: n * cat.productos[id].p, sobra: Math.max(0, n * tam - falta) });
  }
  return out.sort((a, b) => ALIMENTOS[a.k].pasillo - ALIMENTOS[b.k].pasillo || ALIMENTOS[a.k].nombre.localeCompare(ALIMENTOS[b.k].nombre, 'es'));
}

// ——— Despensa
// Cada lote lleva su clave (u): así, en familia, dos personas pueden tocar la despensa a la vez sin pisarse
const claveLibre = (e, u) => { while (e.stock.some(l => l.u === u)) u += 'b'; return u; };
export function guardar(e, k, g, dia, id, u = idNueva()) { const a = ALIMENTOS[k]; e.stock.push({ u: claveLibre(e, u), k, g, cad: sumaDias(dia, a.vida), cong: a.pasillo === 7, ...(id ? { id } : {}) }); }
// Los lotes y lo añadido a mano, siempre en el mismo orden en todos los móviles
export const claveExtra = x => x.id ? 'p:' + x.id : 't:' + x.t.toLowerCase();
const alfa = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export function ordenar(e) {
  e.stock.sort((a, b) => alfa(a.cad, b.cad) || alfa(a.u, b.u));
  for (const xs of [e.extra, e.otros]) xs.sort((a, b) => (a.h || 0) - (b.h || 0) || alfa(claveExtra(a), claveExtra(b)));
}
export function consumir(e, k, g, dia = '') { // primero lo que antes se pasa; lo que ya estaba pasado ese día, lo último
  const mal = l => aguantaHasta(l) < dia, lotes = e.stock.filter(l => l.k === k).sort((a, b) => mal(a) - mal(b) || a.cad.localeCompare(b.cad));
  for (const l of lotes) { const q = Math.min(l.g, g); l.g -= q; g -= q; if (g <= 0) break; }
  e.stock = e.stock.filter(l => l.g > 2);
}
export function comprado(e, cat, sem, items, dia) { // items: [{k, id, n}]
  for (const { k, id, n } of items) {
    const p = cat.productos[id]; if (!p || !(n > 0)) continue;
    guardar(e, k, n * gramos(cat, k, id), dia, undefined, `c${sem.lunes}-${sem.compra.veces}-${k}`); // la misma clave si dos móviles guardan a la vez la misma compra
    delete sem.compra.marcados[k];
  }
  sem.compra.veces++;
  // Lo que se usa después de su fecha y se puede congelar, al congelador
  const caduca = {};
  for (const { h, dia: d } of activos(sem)) for (const k in h.ing) if (ALIMENTOS[k].cong && ALIMENTOS[k].pasillo !== 7 && sumaDias(sem.lunes, d) > sumaDias(dia, ALIMENTOS[k].vida)) caduca[k] = (caduca[k] || 0) + h.ing[k];
  for (const k in caduca) congelar(e, k, caduca[k]);
}
// ——— Lo que se añade a mano a la lista: { t: texto, id: producto o '', n, ya, de: quién lo ha añadido (ids de persona) }
export const alimentoDe = (cat, id) => Object.keys(cat.porAlimento).find(k => cat.porAlimento[k].includes(id));
export function leerExtra(cat, xs, max = 60) {
  return (Array.isArray(xs) ? xs : []).slice(0, max).map(x => {
    const id = typeof x?.id === 'string' && Object.hasOwn(cat.productos, x.id) ? x.id : '';
    const de = [...new Set(Array.isArray(x?.de) ? x.de : [])].filter(p => typeof p === 'string' && /^[a-z0-9]{2,12}$/.test(p)).slice(0, 12);
    return { t: id ? cat.productos[id].n : String(x?.t ?? '').replace(/\s+/g, ' ').trim().slice(0, 60), id, n: Number.isInteger(x?.n) ? limita(x.n, 1, 20) : 1, ya: x?.ya ? 1 : 0, ...(de.length ? { de } : {}), ...(x?.h > 0 && x.h < 1e14 ? { h: +x.h } : {}) };
  }).filter(x => x.t);
}
export const mismoExtra = (a, b) => a.id || b.id ? a.id === b.id : a.t.toLowerCase() === b.t.toLowerCase();
const sumaDe = (a, b) => { const de = [...new Set([...(a.de || []), ...(b.de || [])])]; if (de.length) a.de = de; };
export function anadirExtra(e, cat, x) { // si ya estaba, uno más
  const [y] = leerExtra(cat, [x]); if (!y) return null;
  const ya = e.extra.find(z => mismoExtra(z, y)); if (ya) { ya.n = Math.min(20, ya.n + y.n); ya.ya = 0; sumaDe(ya, y); return ya; }
  if (e.extra.length >= 60) return null;
  y.h = Date.now(); // cuándo se añadió: marca el orden
  e.extra.push(y); return y;
}
export function comprarExtra(e, cat, xs, dia) { // la comida que la app sabe cocinar pasa a la despensa; lo demás solo sale de la lista
  for (const x of xs) { const k = x.id && alimentoDe(cat, x.id); if (k) guardar(e, k, x.n * gramos(cat, k, x.id), dia, undefined, `e${dia}-${x.id}`); }
  e.extra = e.extra.filter(y => !xs.some(x => mismoExtra(x, y)));
}
// De una compra que llega por enlace, lo que aún no está guardado: si ya se ha comprado para esa semana, solo lo que sigue faltando.
// Así se puede abrir el mismo enlace dos veces, o avisar dos veces de la misma lista, sin que se duplique nada
export function sinGuardar(e, cat, sem, { items, extra, no }, dia) {
  const primera = !!sem && !sem.compra.veces && items.length > 0, faltan = new Set(sem && !primera ? lista(e, cat, sem).map(x => x.k) : []);
  const ya = x => x.id && e.stock.some(l => { const d = /^e(\d{4}-\d\d-\d\d)-(.+)$/.exec(l.u); return d && entre(d[1], dia) <= 7 && d[2].replace(/b+$/, '') === x.id; });
  const its = sem ? items.filter(x => primera || faltan.has(x.k)) : [], ex = extra.filter(x => primera || e.extra.some(y => mismoExtra(x, y)) || !ya(x));
  return { items: its, extra: ex, no: sem ? no.filter(k => primera || faltan.has(k)) : [], guardados: (sem ? items.length : 0) - its.length + extra.length - ex.length };
}
// ——— Toda la comida de la tienda (datos/tienda.json) se suma al catálogo. Solo los productos de porAlimento tienen nota y ficha completa
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function unir(cat, tienda) {
  cat.grupos = tienda.grupos; cat.secciones = tienda.secciones; cat.sitio = {}; cat.orden = [];
  for (const [id, sec, n, ean, p, t, uds, un, f, img] of tienda.p) {
    cat.sitio[id] = sec; cat.orden.push(id);
    if (n) cat.productos[id] ??= { n, ean, p, g: 0, t, l: f & 1, cg: f >> 1 & 1, pz: f >> 2 & 1, uds, un: tienda.un[un], esc: f >> 3 & 1, img: img && `https://prod-mercadona.imgix.net/images/${img}${img.includes('.') ? '' : '.jpg'}` };
  }
  // Lo que ha dejado de estar en la tienda online (id: desde cuándo) se propone en último lugar
  cat.fuera = tienda.fuera || {};
  for (const k in cat.porAlimento) if (cat.porAlimento[k].some(id => cat.fuera[id])) cat.porAlimento[k] = [...cat.porAlimento[k]].sort((a, b) => !!cat.fuera[a] - !!cat.fuera[b]);
  return cat;
}
// Gramos que aporta un envase cuando se compra como ese alimento
export function gramos(cat, k, id) {
  const p = cat.productos[id], a = ALIMENTOS[k]; if (p.g) return p.g;
  if (p.t) return Math.round(p.t * (p.cg || p.esc ? 1 : a.util || 1));
  return a.ud && p.uds ? a.ud * p.uds : cat.productos[cat.porAlimento[k][0]].g;
}
export function buscarProductos(cat, q) {
  const ps = llano(q).split(/[^a-z0-9%]+/).filter(w => w && !['de', 'del', 'la', 'el', 'con', 'en', 'y'].includes(w)).map(w => w.length > 4 ? w.replace(/([^aeiou])es$|([aeiou])s$/, '$1$2') : w); if (!ps.length) return [];
  cat.texto ??= (cat.orden || Object.values(cat.porAlimento).flat()).map((id, i) => {
    const k = alimentoDe(cat, id), s = cat.secciones?.[cat.sitio[id]];
    return { id, k, i, n: ' ' + llano(cat.productos[id].n), mas: ' ' + llano(`${k ? ALIMENTOS[k].nombre : ''} ${s ? `${s[2]} ${cat.grupos[s[0]][1][s[1]]}` : ''}`), r: k ? cat.porAlimento[k].indexOf(id) : 50 };
  });
  const entera = new RegExp(`^ ${ps[0].replace(/[^a-z0-9]/g, '.')}(e?s)?( |$)`); // «pan» antes que «panceta»
  return cat.texto.flatMap(x => {
    let o = 0; for (const p of ps) { if (x.n.includes(' ' + p)) continue; if (!x.mas.includes(' ' + p)) return []; o += 100; }
    return [{ id: x.id, k: x.k, i: x.i, o: o + (entera.test(x.n) ? 0 : x.n.startsWith(' ' + ps[0]) ? 55 : 60) + x.r }];
  }).sort((a, b) => a.o - b.o || a.i - b.i);
}
// Alimentos por nombre, para los gustos: cada palabra escrita tiene que empezar alguna del nombre o de sus formas de llamarlo
const APODOS = { pollo: 'ave', picada: 'carne picada', calamar: 'chipirones', gambas: 'marisco', boniato: 'batata', judia: 'judias habichuelas', platano: 'banana', aguacate: 'palta', caqui: 'kaki persimon', melocoton: 'nectarina paraguayo', panceta: 'beicon tocino', bacon: 'beicon', york: 'jamon york', batido: 'quark skyr', cacahueteent: 'mani', tofu: 'soja vegano', seitan: 'vegano', lubina: 'pescado blanco', maiz: 'elote', nata: 'crema', alubia: 'judias blancas fabes', alubiaroja: 'judias pintas frijoles', parmesano: 'manchego parmesano grana', emperador: 'pez espada', picante: 'guindilla cayena chile', bebidasoja: 'leche de soja', bebidaavena: 'leche de avena', bebidaalmendra: 'leche de almendras', hierbabuena: 'menta', tomatetri: 'tomate en lata' };
const DE_TODOS = { queso: 'queso', cottage: 'queso', burrata: 'queso', untar: 'queso', fundir: 'queso', quesoazul: 'queso', mascarpone: 'queso', magra: 'carne', roja: 'carne', blanco: 'pescado', azul: 'pescado azul', conserva: 'pescado lata', marisco: 'marisco', legumbre: 'legumbre', fruto: 'fruto seco', semilla: 'semillas', pan: 'pan', leche: 'leche', yogur: 'yogur' };
const NOMBRES = Object.entries(ALIMENTOS).map(([k, a]) => [k, ' ' + llano(`${a.nombre} ${APODOS[k] || ''} ${DE_TODOS[a.g] || ''}`)]);
export const buscaAlimentos = q => { const ps = palabras(q); return ps.length ? NOMBRES.filter(([, n]) => ps.every(p => n.includes(' ' + p))).sort((a, b) => b[1].startsWith(' ' + ps[0]) - a[1].startsWith(' ' + ps[0]) || a[1].localeCompare(b[1])).map(([k]) => k) : []; };
// Platos por su nombre o por lo que llevan, para cambiar una marca. Van antes los que lo tienen en el nombre
const DE_ALIMENTO = Object.fromEntries(NOMBRES); let platos = null;
export function buscaPlatos(q) {
  const ps = palabras(q); if (!ps.length) return [];
  platos ??= RECETAS.map(r => ({ r, n: ' ' + llano(r.nombre).replace(/[^a-z0-9]+/g, ' ') + ' ', i: r.ing.map(i => DE_ALIMENTO[i.k]).join('') + ` ${llano(ORIGENES[r.o] || '')} ${{ D: 'desayuno', M: 'merienda' }[r.m] || 'comida cena'}` }));
  const nota = x => { const en = ps.filter(p => x.n.includes(' ' + p)).length; return en < ps.length ? 9 - en / ps.length : (x.n.startsWith(' ' + ps[0]) ? 0 : 2) + (ps.every(p => new RegExp(` ${p}(e?s)? `).test(x.n)) ? 0 : 1); };
  return platos.filter(x => ps.every(p => x.n.includes(' ' + p) || x.i.includes(' ' + p))).map(x => [nota(x), x.r]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
// Con qué alimentos del menú se corresponde un producto { id } o un texto { t }, del más parecido al menos. «si»: el nombre coincide del todo
const palabras = s => llano(s).split(/[^a-z0-9]+/).filter(w => w && !['de', 'del', 'la', 'el', 'con', 'en', 'y', 'o'].includes(w)).map(w => w.length > 3 ? w.replace(/([^aeiou])es$|([aeiou])s$/, '$1$2') : w);
export function comoAlimento(cat, { id, t }) {
  const suyo = id && alimentoDe(cat, id); if (suyo) return [{ k: suyo, si: true }];
  const n = palabras(id ? cat.productos[id].n : t || ''), sitio = id && new Set(parecidos(cat, [id]));
  return Object.keys(cat.porAlimento).filter(k => !sitio || cat.porAlimento[k].some(i => sitio.has(i))).map(k => { const a = palabras(ALIMENTOS[k].nombre), v = a.filter(w => n.includes(w)).length / a.length; return { k, v, si: v === 1 && a[0] === n[0] && (!!id || a.length === n.length) }; })
    .filter(x => x.v > 0).sort((a, b) => b.si - a.si || b.v - a.v).slice(0, 4).map(({ k, si }) => ({ k, si }));
}
export const parecidos = (cat, ids) => { const s = new Set(ids.map(id => cat.sitio?.[id]).filter(x => x !== undefined)); return (cat.orden || []).filter(id => s.has(cat.sitio[id])); };
// Cambiar un artículo del menú por cualquier otro de la tienda. Devuelve qué ha pasado:
// 'producto' (lo mismo, de otra clase), 'platos' (otro alimento parecido: cambia también en los platos) o 'aparte' (no se parece: ocupa su sitio en la lista y los platos no cambian)
export function cambiarTodo(e, cat, sem, k, k2) {
  for (const x of activos(sem).filter(x => x.h.ing[k])) {
    if (x.h.postre === k) { x.h.postre = k2; racionar(e, sem, x.dia, x.m, x.p); if (!sem.compra.veces) ajustar(e, cat, sem); }
    if (x.h.ing[k]) sustituir(e, cat, sem, x.dia, x.m, k, k2, x.p);
  }
}
export function intercambiar(e, cat, sem, k, id, quien) {
  const c = sem.compra, k2 = cat.porAlimento[k].includes(id) ? k : alimentoDe(cat, id), elige = q => { c.elegidos[q] = id; c.nohay[q] = (c.nohay[q] || []).filter(x => x !== id); delete c.marcados[q]; if (!c.veces) ajustar(e, cat, sem); };
  if (k2 === k || (!k2 && parecidos(cat, cat.porAlimento[k]).includes(id))) { elige(k); return 'producto'; }
  if (k2 && equivalentes(e.personas, k).includes(k2)) { cambiarTodo(e, cat, sem, k, k2); delete c.omitidos?.[k2]; elige(k2); return 'platos'; }
  if (!anadirExtra(e, cat, { id, de: [quien] })) return null;
  (c.omitidos ??= {})[k] = 1; delete c.marcados[k]; return 'aparte';
}
export function cambiarExtra(e, cat, i, id) {
  const [x] = e.extra.splice(i, 1), y = { t: cat.productos[id].n, id, n: x.n, ya: 0, ...(x.de ? { de: x.de } : {}), ...(x.h ? { h: x.h } : {}) }, ya = e.extra.find(z => mismoExtra(z, y));
  if (ya) { ya.n = Math.min(20, ya.n + y.n); ya.ya = 0; sumaDe(ya, y); } else e.extra.splice(i, 0, y);
}
export function congelar(e, k, g) {
  if (!ALIMENTOS[k].cong) return 0;
  let hecho = 0;
  for (const l of e.stock.filter(l => l.k === k && !l.cong).sort((a, b) => b.cad.localeCompare(a.cad))) {
    const q = Math.min(l.g, g - hecho); if (q <= 2) break;
    l.g -= q; hecho += q; e.stock.push({ u: claveLibre(e, l.u + 'f'), k, g: q, cad: sumaDias(l.cad, 90), cong: true });
  }
  e.stock = e.stock.filter(l => l.g > 2);
  return hecho;
}
export function cocinado(e, sem, dia, m, p) { const h = huecoDe(sem, dia, m, p); if (!h || h.hecho || h.fuera || !h.r) return false; const st = stockTotal(e), otras = sem.compra.veces ? {} : reserva(e, sem); for (const [k, g] of Object.entries(h.ing)) consumir(e, k, Math.min(g, Math.max(0, (st[k] || 0) - (otras[k] || 0))), sumaDias(sem.lunes, dia)); h.hecho = 1; return true; }
// Da por comidos los días que ya han pasado y los descuenta de la despensa. Devuelve si ha cambiado algo
export function ponerAlDia(e, hoy) {
  let algo = false;
  for (const l of Object.keys(e.semanas).sort()) for (const x of todos(e.semanas[l])) if (sumaDias(l, x.dia) < hoy && cocinado(e, e.semanas[l], x.dia, x.m, x.p)) algo = true;
  return algo;
}
export const libre = (e, sem, salvo) => { const st = stockTotal(e), n = sem ? necesidades(sem, 'ing', salvo) : {}, otras = reserva(e, sem, true); const t = {}; for (const k in st) { const q = st[k] - (n[k] || 0) - (otras[k] || 0); if (q > 2) t[k] = q; } return t; };

// ——— Cambios de plato
export function faltanPara(e, sem, ing, h) { const l = libre(e, sem, h); return Object.entries(ing).filter(([k, g]) => (l[k] || 0) < g * .85).map(([k]) => k); }
// Un capricho solo se cambia por otro capricho; con «normal», por un plato que no lo sea, y con «todo» vale cualquiera
export function alternativas(e, cat, sem, dia, m, est = '', p = null, que = '') {
  const h = huecoDe(sem, dia, m, p), solo = que !== 'todo' && esCapricho(h), comprada = sem.compra.veces > 0, gente = comen(e, { ...h, fuera: false }, m, p);
  const quien = gente.length ? gente : e.personas, arregla = r => arreglo(quien, r, sem.lunes, { dias: compartido(m) ? dia - sem.inicio : 0, hay: enCasa(e) }), goloso = r => r.cap ? POR_ID[h.r]?.cap ? -8 : 60 : 0, va = r => r.m.includes(m) && r.id !== h.r && (!solo || !r.cap === (que === 'normal')) && toca(r, sem.lunes) && (!est || r.estilo.includes(est)) && sirve(quien, r, sem.lunes);
  if (compartido(m)) {
    const otros = activos(sem).filter(x => x.h !== h && compartido(x.m)).map(x => ({ ...sitio(e, x.h, x.dia, x.m, null), r: POR_ID[x.h.r] }));
    const ctx = contexto(e, { modo: sem.modo, inicio: sem.inicio, lunes: sem.lunes, quierePrep: sem.quierePrep, previos: previosDe(e, sem.lunes, sem.inicio) }), yo = sitio(e, { ...h, fuera: false }, dia, m, null);
    if (!yo.quien.length) yo.quien = quien.map(q => q.id);
    if (sem.tope && !comprada && h.r) { ctx.tope = 1; coste(e, cat, [...otros, { ...yo, r: POR_ID[h.r] }], ctx); ctx.tope = Math.max(1, sem.tope - gastoExtra(e, cat) - gasto(e, cat, sem) + ctx.caja); } // primero, los que no se pasan del tope
    return RECETAS.filter(va).map(r => {
        const subs = arregla(r);
        const faltan = comprada ? faltanPara(e, sem, sumaIng(quien.map(q => raciones(r, objetivoHueco(q.perfil, dia, m), subs, h.postre && gusto(q, h.postre) > 0 ? h.postre : null))), h) : [];
        const c = coste(e, cat, [...otros, { ...yo, r }], ctx);
        return { r, subs, faltan, c: c + goloso(r) + faltan.length * 6 };
      }).sort((a, b) => a.c - b.c);
  }
  // Si se quita un dulce, lo primero es la merienda de los demás días
  const q = quien[0], suya = esCapricho(h) ? sem.dias.map(d => d[m]?.[p]?.r).find(id => id && !POR_ID[id].cap) : null;
  return RECETAS.filter(va).map(r => {
      const subs = arregla(r), faltan = comprada ? faltanPara(e, sem, raciones(r, objetivoHueco(q.perfil, dia, m), subs, null), h) : [];
      return { r, subs, faltan, c: -preferencia(q, r) - EPOCA / 2 * apetece(r, sem.lunes) + goloso(r) + faltan.length * 6 + (porProbar(q, r) ? 3 : 0) - (r.id === suya ? 10 : 0) };
    }).sort((a, b) => a.c - b.c);
}
// El que entra solo cuando alguien no puede comer el que había. Si era un capricho y no queda otro que valga, un plato normal antes que nada
function relevo(e, cat, sem, dia, m, est, p = null) {
  if (esCapricho(huecoDe(sem, dia, m, p))) for (const x of new Set([est, ''])) { const a = alternativas(e, cat, sem, dia, m, x, p).find(a => !a.faltan.length); if (a) return a; }
  return alternativas(e, cat, sem, dia, m, est, p, 'todo')[0] || alternativas(e, cat, sem, dia, m, '', p, 'todo')[0];
}
export function cambiar(e, cat, sem, dia, m, id, est, p) {
  const h = huecoDe(sem, dia, m, p), eraCapricho = esCapricho(h);
  h.r = id; h.subs = {}; h.fuera = false; if (est !== undefined) h.est = est;
  if (compartido(m) && e.personas.every(q => h.no[q.id])) h.no = {};
  h.subs = arreglo(comen(e, h, m, p), POR_ID[id], sem.lunes, { dias: compartido(m) ? dia - sem.inicio : 0, hay: enCasa(e) }) || {};
  // Detrás de un capricho no toca fruta; si vuelve un plato normal, la de los demás días
  if (m === 'C') { if (esCapricho(h)) h.postre = null; else if (eraCapricho && !h.postre) h.postre = sem.dias.find(d => d.C.postre)?.C.postre || null; }
  racionar(e, sem, dia, m, p);
  if (sem.compra.veces) { // ya comprado: las cantidades del resto no se tocan, salvo para hacer sitio a un capricho (o devolvérselo a los demás días)
    if (eraCapricho || esCapricho(h)) for (let i = dia + 1; i < 7; i++) recuadra(e, sem, i);
    return;
  }
  ajustar(e, cat, sem);
}
export function sustituir(e, cat, sem, dia, m, k, k2, p) {
  const h = huecoDe(sem, dia, m, p);
  const orig = Object.keys(h.subs).find(o => h.subs[o] === k) || k;
  if (orig === k2) delete h.subs[orig]; else h.subs[orig] = k2;
  racionar(e, sem, dia, m, p);
  if (!sem.compra.veces) ajustar(e, cat, sem);
}
// Alimentos por los que se puede cambiar otro: del mismo tipo y que nadie de los que comen tenga en «no lo como»
export function equivalentes(gente, k, presentes = []) { const g = x => gente.reduce((t, p) => t + gusto(p, x), 0); return ALIMENTOS[k].g === 'preparado' ? [] : Object.keys(ALIMENTOS).filter(x => x !== k && ALIMENTOS[x].g === ALIMENTOS[k].g && enTemporada(x, iso(new Date())) && gente.every(p => gusto(p, x) > 0) && !presentes.includes(x)).sort((a, b) => g(b) - g(a)); }

// Comer fuera. Antes de comprar, sale de la lista. Después, lo fresco se adelanta a otro hueco y se guarda lo que aguanta.
// quien: el id de la persona que no come en casa (en comida y cena, si quedan otros, solo cambian las raciones). Sin quien, nadie come en casa.
export function comerFuera(e, cat, sem, dia, m, hoy, quien) {
  const h = huecoDe(sem, dia, m, compartido(m) ? null : quien), res = { movido: null, guardado: [], parcial: false };
  if (!h || h.fuera || h.hecho) return res;
  // Ese día había un capricho: lo que se había recortado para compensarlo, ese día y los demás, se vuelve a cuadrar
  const goloso = todos(sem).some(x => x.dia === dia && !x.h.fuera && esCapricho(x.h));
  if (compartido(m) && quien && e.personas.some(q => q.id !== quien && !h.no[q.id])) {
    h.no[quien] = 1; res.parcial = true;
    if (h.r) { racionaHueco(e, sem, h, dia, m, null); if (!sem.compra.veces) ajustar(e, cat, sem); else if (goloso) for (let i = dia + 1; i < 7; i++) recuadra(e, sem, i); }
    return res;
  }
  if (compartido(m)) { if (quien) h.no[quien] = 1; else for (const q of e.personas) h.no[q.id] = 1; }
  const antes = libre(e, sem);
  h.fuera = true;
  if (!sem.compra.veces) { ajustar(e, cat, sem); return res; }
  if (!h.r) return res;
  for (let i = dia; i < (goloso ? 7 : dia + 1); i++) recuadra(e, sem, i); // lo que queda de ese día, a su medida
  const urgencia = x => Math.min(999, ...Object.keys(x.ing).filter(k => !ALIMENTOS[k].cong && ALIMENTOS[k].vida <= 30 && !ALIMENTOS[k].ud).map(k => { const l = e.stock.filter(s => s.k === k).sort((a, b) => a.cad.localeCompare(b.cad))[0]; return l ? entre(sem.lunes, l.cad) : 99; }), ...Object.keys(x.ing).filter(k => ALIMENTOS[k].cong).map(k => { const l = e.stock.find(s => s.k === k && !s.cong); return l ? entre(sem.lunes, l.cad) + 1 : 99; }));
  if ('CN'.includes(m) && faltanPara(e, sem, h.ing, h).length === 0) {
    const mia = urgencia(h);
    const cand = activos(sem).filter(x => (x.dia > dia || (x.dia === dia && m === 'C' && x.m === 'N')) && 'CN'.includes(x.m) && x.dia <= mia && x.h.r !== h.r && POR_ID[h.r].m.includes(x.m) && !x.h.est && comen(e, x.h, x.m).every(q => permitida(q, POR_ID[h.r], h.subs)))
      .map(x => ({ ...x, u: urgencia(x.h) })).filter(x => x.u > mia).sort((a, b) => b.u - a.u || a.dia - b.dia)[0];
    if (cand) {
      const fuera = cand.h.r;
      for (const c of ['r', 'subs', 'por', 'base', 'ing']) [cand.h[c], h[c]] = [h[c], cand.h[c]];
      // el postre pertenece a la comida, no al plato
      const quita = x => { for (const q of ['base', 'ing']) for (const k in x[q]) if (x[q][k] < .01) delete x[q][k]; };
      // Lo comprado (ing) puede estar redondeado al envase: se mueve en la misma proporción que lo calculado (base)
      const pasaFruta = (de, a, k) => { const g = racionFruta(k), f = de.base[k] ? (de.ing[k] ?? de.base[k]) / de.base[k] : 1; for (const [q, x] of [['base', g], ['ing', g * f]]) { de[q][k] = (de[q][k] || 0) - x; a[q][k] = (a[q][k] || 0) + x; } };
      if (m === 'C' && cand.m === 'N' && h.postre) pasaFruta(cand.h, h, h.postre);
      if (m === 'N' && cand.m === 'C' && cand.h.postre) pasaFruta(h, cand.h, cand.h.postre);
      else if (m === 'C' && cand.m === 'C' && h.postre !== cand.h.postre) [h.postre, cand.h.postre] = [cand.h.postre, h.postre];
      quita(h); quita(cand.h);
      if (e.personas.length > 1) racionaHueco(e, sem, cand.h, cand.dia, cand.m, null); // otros comensales, otras raciones
      else recuadra(e, sem, cand.dia);
      res.movido = { r: cand.h.r, dia: cand.dia, m: cand.m, sale: fuera };
    }
  }
  // Lo que queda libre y no llega a la próxima semana, al congelador
  const ahora = libre(e, sem), finSemana = sumaDias(sem.lunes, 9);
  for (const k in ahora) {
    const g = ahora[k] - (antes[k] || 0); if (g <= 3) continue;
    const lote = e.stock.filter(l => l.k === k).sort((a, b) => b.cad.localeCompare(a.cad))[0];
    let donde = lote.cong ? 'congelador' : ALIMENTOS[k].pasillo === 6 ? 'despensa' : 'nevera';
    if (!lote.cong && lote.cad < finSemana && ALIMENTOS[k].cong && congelar(e, k, g)) donde = 'congelador';
    res.guardado.push({ k, g: Math.round(g), donde });
  }
  return res;
}
export function volverACasa(e, cat, sem, dia, m, quien) {
  const p = compartido(m) ? null : quien, h = huecoDe(sem, dia, m, p);
  if (compartido(m)) { if (quien) delete h.no[quien]; else h.no = {}; if (!e.personas.some(q => !h.no[q.id])) h.no = {}; }
  h.fuera = false;
  const otra = compartido(m) && activos(sem).some(x => x.h !== h && compartido(x.m) && x.h.r === h.r); // mientras tanto se ha puesto ese plato otro día
  if (!h.r || otra || (compartido(m) && !((sem.compra.veces && comen(e, h, m).every(q => permitida(q, POR_ID[h.r], h.subs))) || reparar(e, sem, h, dia, m)))) { const a = relevo(e, cat, sem, dia, m, h.est, p); if (a) { h.r = a.r.id; h.subs = a.subs; } }
  racionar(e, sem, dia, m, p);
  if (!sem.compra.veces) ajustar(e, cat, sem);
}

// ——— Pausa: unos días sin seguir el menú (vacaciones). pausas: [{f: desde, h: día en que se vuelve, o '' si no se sabe}]
export const pausaDe = (e, f) => e.pausas?.find(x => x.f <= f && (!x.h || f < x.h)) || null;
export const enPausa = (e, f) => !!pausaDe(e, f);
export function pausar(e, hoy, h = '') { const x = pausaDe(e, hoy); if (x) x.h = h; else e.pausas = [...(e.pausas || []), { f: hoy, h }].slice(-12); }
export function reanudar(e, hoy) { const x = pausaDe(e, hoy); if (!x) return; x.h = hoy; e.pausas = e.pausas.filter(y => !y.h || y.h > y.f); if (!e.pausas.length) delete e.pausas; }
// Pone las semanas de acuerdo con las pausas, de hoy en adelante: esos platos no se cocinan, no se compran y no gastan despensa, pero se guardan por si se vuelve antes.
// Se puede llamar siempre: si ya está todo en su sitio no toca nada. Devuelve si ha cambiado algo
export function ponPausas(e, cat, hoy) {
  let algo = false;
  for (const l of Object.keys(e.semanas).sort()) {
    if (sumaDias(l, 6) < hoy) continue;
    const sem = e.semanas[l], van = [], vuelven = [], cae = dia => enPausa(e, sumaDias(l, dia));
    for (const x of todos(sem)) { if (sumaDias(l, x.dia) < hoy || x.h.hecho) continue; if (cae(x.dia)) { if (!x.h.fuera || (!x.h.pausa && !x.h.r && x.dia < sem.inicio)) van.push(x); } else if (x.h.pausa) vuelven.push(x); }
    if (!van.length && !vuelven.length) continue;
    algo = true;
    const goloso = van.some(x => !x.h.fuera && esCapricho(x.h)), cambia = vuelven.length || van.some(x => !x.h.fuera);
    for (const { h } of van) { h.fuera = true; h.pausa = 1; }
    for (const { h, m } of vuelven) { delete h.pausa; h.fuera = compartido(m) && e.personas.every(q => h.no[q.id]); }
    // La semana que aún no ha empezado empieza el día que se vuelve
    const primero = [0, 1, 2, 3, 4, 5, 6].find(i => !cae(i)); if (l > hoy) sem.inicio = primero ?? 0; else for (const x of vuelven) sem.inicio = Math.min(sem.inicio, x.dia);
    if (!cambia) continue; // solo había huecos vacíos: las cantidades no se tocan
    for (const { h, dia, m, p } of vuelven) {
      if (h.fuera) continue;
      const otra = compartido(m) && activos(sem).some(x => x.h !== h && compartido(x.m) && x.h.r === h.r);
      if (!h.r || otra || !comen(e, h, m, p).every(q => permitida(q, POR_ID[h.r], h.subs))) { const a = relevo(e, cat, sem, dia, m, h.est, p); if (a) { h.r = a.r.id; h.subs = a.subs; h.por = {}; } }
      if (h.r && !suma(e, h, m, p)) racionaHueco(e, sem, h, dia, m, p);
    }
    if (!sem.compra.veces) ajustar(e, cat, sem); else if (goloso || vuelven.some(x => esCapricho(x.h))) for (let i = 0; i < 7; i++) if (sumaDias(l, i) >= hoy && !cae(i)) recuadra(e, sem, i);
  }
  return algo;
}

// Avisos de congelar y descongelar para un día concreto de la semana
export function tareas(e, sem, dia) {
  const cong = [], saca = [];
  const usos = activos(sem);
  if (!sem.compra.veces && dia === sem.inicio) {
    const t = {};
    for (const { h, dia: d } of usos) for (const k in h.ing) { const a = ALIMENTOS[k]; if (a.cong && a.pasillo !== 7 && a.vida < d - sem.inicio) t[k] = (t[k] || 0) + h.ing[k]; }
    for (const k in t) cong.push({ k, g: Math.round(t[k]) });
  }
  return { cong, saca: descongela(e, sem, dia) };
}
// Lo que hay que pasar del congelador a la nevera para mañana. El domingo, para el lunes de la semana siguiente (sem puede no existir)
export function descongela(e, sem, dia, lunes = sem?.lunes) {
  const saca = [], domingo = dia === 6, s = domingo ? e.semanas[sumaDias(lunes, 7)] : sem; if (!s || (!domingo && !s.compra.veces)) return saca;
  const antes = domingo && sem ? necesidades(sem) : {}; // lo fresco que aún se gasta hoy
  for (const { h, dia: d, m } of activos(s)) if (d === (dia + 1) % 7) for (const k in h.ing) {
    const a = ALIMENTOS[k]; if (['verdura', 'fruta', 'hoja'].includes(a.g)) continue;
    const de = c => e.stock.filter(l => l.k === k && !!l.cong === c).reduce((t, l) => t + l.g, 0), hoy = antes[k] || 0, fresco = Math.max(0, de(false) - hoy), hielo = de(true) - Math.max(0, hoy - de(false));
    if (hielo > 2 && fresco < h.ing[k] * .9) saca.push({ k, g: h.ing[k], m });
  }
  return saca;
}
// Marca de un plato para una persona: -1 «No», 1 «Me gusta», 2 «Top», 0 sin marcar
export const PLATO = { [-1]: 'No', 1: 'Me gusta', 2: 'Top' };
export function marcar(p, id, v) { if (!v) delete p.notas[id]; else p.notas[id] = v < 0 ? -3 : v >= 2 ? 3 : 1; }
export const marcaDe = (p, id) => { const n = p.notas[id] ?? 0; return n >= 2.5 ? 2 : Math.sign(n); };
// Lo que queda de semana, sin platos a los que alguien que come ese día ha dicho «No». Devuelve qué se ha cambiado: [[el de antes, el nuevo]]
export function quitaNo(e, cat, sem, desde = 0) {
  const out = [], de = new Map();
  for (const { h, dia, m, p } of activos(sem)) {
    const id = h.r; if (dia < desde || !comen(e, h, m, p).some(q => noQuiere(q, id))) continue;
    // El desayuno y la merienda se repiten varios días: el nuevo, también, y que no sea el mismo de los otros días
    const k = p + m + id, otros = p && new Set(sem.dias.map(d => d[m][p]?.r)), nuevo = p && (de.get(k) || (xs => xs.find(a => !a.faltan.length && !otros.has(a.r.id)) || xs.find(a => !otros.has(a.r.id)))(alternativas(e, cat, sem, dia, m, '', p).filter(a => !a.r.cap === !esCapricho(h)))?.r.id) || relevo(e, cat, sem, dia, m, h.est, p)?.r.id;
    if (!nuevo) continue;
    if (p) de.set(k, nuevo);
    cambiar(e, cat, sem, dia, m, nuevo, undefined, p); if (!out.some(x => x[0] === id && x[1] === nuevo)) out.push([id, nuevo]);
  }
  return out;
}

export function balance(sem) { // cuenta los platos de comida y cena en casa
  const t = { pescado: 0, azul: 0, legumbre: 0, roja: 0 };
  sem.dias.forEach(d => ['C', 'N'].forEach(m => { const h = d[m]; if (h.r && !h.fuera) for (const k in t) t[k] += grupos[h.r][k]; }));
  return t;
}

// ——— Textos de cantidades
export function cantidad(k, g) {
  const a = ALIMENTOS[k];
  if (a.udNombre) {
    const n = Math.round(g / a.ud * 2) / 2;
    if (n === .5) return `medio ${a.udNombre[0]}`;
    return `${String(n).replace('.', ',')} ${n > 1 ? a.udNombre[1] : a.udNombre[0]}`;
  }
  return `${Math.round(g)} ${a.ml ? 'ml' : 'g'}`;
}
export function conNombre(k, g) { const a = ALIMENTOS[k]; return a.udNombre ? cantidad(k, g) : `${cantidad(k, g)} de ${a.nombre[0].toLowerCase() + a.nombre.slice(1)}`; }
// Nombre, pasos y básicos con los cambios de ese hueco
export const nombrePlato = h => nombreDe(POR_ID[h.r], h.subs);
export const pasosPlato = h => pasosDe(POR_ID[h.r], h.subs);
export const basicosPlato = h => basicosDe(POR_ID[h.r], h.subs);

// ——— Enlaces: el contenido viaja en la parte # de la dirección, que el navegador no envía a ningún servidor
// Enlace corto, solo con letras y números para que ninguna app de mensajes lo corte: 1, día, y por producto su número y cuántos (A=1, B=2…). Tras un guion, lo que no había (en minúscula) o lo añadido a mano (cuántos y su número tras una Q, o su texto) o lo cambiado por otro producto de la tienda (cuántos, P, su número, Z y el alimento).
const dia36 = f => Math.round(Date.parse(f + 'T00:00:00Z') / 864e5).toString(36).padStart(4, '0');
const numero36 = id => { const [a, b] = id.split('.'); return (b ? '0' + b : '') + (+a).toString(36); };
const de36 = c => c[0] === '0' ? parseInt(c.slice(2), 36) + '.' + c[1] : String(parseInt(c, 36));
const cifra = t => t.split('').map(c => /[a-z0-9]/.test(c) ? c : c === ' ' ? 'S' : /[A-Z]/.test(c) ? 'U' + c.toLowerCase() : 'X' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
const descifra = s => s.replace(/S|U([a-z])|X([0-9a-f]{4})/g, (m, u, x) => u ? u.toUpperCase() : x ? String.fromCharCode(parseInt(x, 16)) : ' ');
const suyo = ([k, id]) => ALIMENTOS[k].ids.includes(id);
export const enlace = (f, items, no = [], extra = []) => '1' + dia36(f) + items.filter(suyo).map(([, id, n]) => { const c = numero36(id); let s = ''; for (; n > 26; n -= 26) s += c + 'Z'; return s + c + String.fromCharCode(64 + n); }).join('') + no.map(k => '-' + k).join('') + items.filter(x => !suyo(x)).map(([k, id, n]) => '-' + String.fromCharCode(64 + Math.min(26, n)) + 'P' + numero36(id) + 'Z' + k).join('') + extra.map(x => '-' + String.fromCharCode(64 + x.n) + (x.id ? 'Q' + numero36(x.id) : cifra(x.t))).join('');
export function leerEnlace(cat, s) {
  if (!/^1[0-9a-z]{4}/.test(s)) return leerItems(cat, descodifica(s)); // enlaces antiguos
  const d = new Date(parseInt(s.slice(1, 5), 36) * 864e5), [cosas, ...no] = s.slice(5).split('-'), de = {}, n = new Map();
  if (isNaN(d)) return null;
  for (const [k, ids] of Object.entries(cat.porAlimento)) for (const id of ids) de[id] ??= k;
  for (const [, c, v] of cosas.matchAll(/([0-9a-z]+)([A-Z])/g)) { const id = de36(c); if (Object.hasOwn(de, id)) n.set(id, (n.get(id) || 0) + v.charCodeAt(0) - 64); }
  return leerItems(cat, { v: 1, f: d.toISOString().slice(0, 10), i: [...n].map(([id, v]) => [de[id], id, v]).concat(no.map(z => /^([A-Z])P([0-9a-z]+)Z(\w+)$/.exec(z)).filter(Boolean).map(z => [z[3], de36(z[2]), z[1].charCodeAt(0) - 64])), no, x: no.filter(z => /^[A-T][^P]/.test(z)).map(z => ({ n: z.charCodeAt(0) - 64, ...(z[1] === 'Q' ? { id: de36(z.slice(2)) } : { t: descifra(z.slice(1)) }) })) });
}
export const codifica = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function descodifica(s) { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; } }
export function leerItems(cat, o) { // valida lo que llega de fuera
  if (!o || typeof o !== 'object' || o.v !== 1 || !/^\d{4}-\d\d-\d\d$/.test(o.f) || !Array.isArray(o.i)) return null;
  const i = o.i.filter(x => Array.isArray(x) && Object.hasOwn(ALIMENTOS, x[0]) && typeof x[1] === 'string' && Object.hasOwn(cat.productos, x[1]) && Number.isInteger(x[2]) && x[2] > 0 && x[2] < 50).map(([k, id, n]) => ({ k, id, n }));
  const no = Array.isArray(o.no) ? o.no.filter(k => typeof k === 'string' && Object.hasOwn(ALIMENTOS, k)) : [];
  return { f: o.f, items: i, no, extra: leerExtra(cat, o.x, 120) };
}
export const vacio = () => ({ v: 2, personas: [], semanas: {}, stock: [], otros: [], extra: [], ultima: null }); // otros: lo que hay en casa y el menú no usa
// Datos de antes de la familia (una sola persona): pasan a ser la primera persona de la casa
export function deUno(o) {
  const p = { id: o.id || idNueva(), nombre: o.nombre || '', perfil: o.perfil, gustos: Object.fromEntries(Object.entries(o.gustos || {}).map(([k, v]) => [k, v === 3 ? 4 : v])), notas: { ...o.notas }, fuera: {} };
  const semanas = {};
  for (const [l, s] of Object.entries(o.semanas || {})) semanas[l] = { ...s, dias: s.dias.map(d => ({ D: { [p.id]: d.D }, C: { ...d.C, no: d.C.fuera ? { [p.id]: 1 } : {}, por: d.C.r ? { [p.id]: d.C.base } : {} }, M: { [p.id]: d.M }, N: { ...d.N, no: d.N.fuera ? { [p.id]: 1 } : {}, por: d.N.r ? { [p.id]: d.N.base } : {} } })) };
  for (const s of Object.values(semanas)) for (const d of s.dias) for (const m of ['D', 'M']) { const h = d[m][p.id]; h.por = h.r ? { [p.id]: h.base } : {}; }
  return { v: 2, personas: [p], semanas, stock: o.stock || [], otros: [], extra: o.extra || [], ultima: o.ultima || null };
}
